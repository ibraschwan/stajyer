// stajyer-ax: snaps a rough on-screen point to the real UI element it is about, using the
// macOS Accessibility tree of the app under that point.
//
//   stajyer-ax <x> <y> [label]     (global screen points, top-left origin)
//   → {"ok":true,"x":..,"y":..,"w":..,"h":..,"role":"AXButton","title":"…","match":0.5,"pid":123}
//   → {"ok":false,"reason":"not-trusted" | "no-app" | "no-element"}
//
// The app under the point is found front-to-back in the window list, skipping our own
// windows, so the overlay never hides what it is pointing at. Chromium/Electron apps are
// asked to expose their web content (AXManualAccessibility).

import Cocoa
import ApplicationServices

func out(_ dict: [String: Any]) -> Never {
    let data = try! JSONSerialization.data(withJSONObject: dict)
    print(String(data: data, encoding: .utf8)!)
    exit(0)
}

let args = CommandLine.arguments
guard args.count >= 3, let px = Double(args[1]), let py = Double(args[2]) else {
    out(["ok": false, "reason": "usage"])
}
let label = args.count > 3 ? args[3] : ""
guard AXIsProcessTrusted() else { out(["ok": false, "reason": "not-trusted"]) }

let ownPid = getppid() // the Stajyer app that launched us
let point = CGPoint(x: px, y: py)

// ---- app under the point (front to back, skipping our own windows and menus/overlays)
func appUnder(_ p: CGPoint) -> pid_t? {
    guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { return nil }
    for w in list {
        guard let pid = w[kCGWindowOwnerPID as String] as? pid_t, pid != ownPid,
              let layer = w[kCGWindowLayer as String] as? Int, layer == 0,
              let b = w[kCGWindowBounds as String] as? [String: CGFloat] else { continue }
        let r = CGRect(x: b["X"] ?? 0, y: b["Y"] ?? 0, width: b["Width"] ?? 0, height: b["Height"] ?? 0)
        if (w[kCGWindowAlpha as String] as? Double ?? 1) < 0.05 { continue }
        if r.contains(p) { return pid }
    }
    return nil
}

guard let pid = appUnder(point) else { out(["ok": false, "reason": "no-app"]) }
let app = AXUIElementCreateApplication(pid)
AXUIElementSetAttributeValue(app, "AXManualAccessibility" as CFString, kCFBooleanTrue)
AXUIElementSetMessagingTimeout(app, 0.25)

// ---- attribute helpers
func str(_ el: AXUIElement, _ attr: String) -> String {
    var v: CFTypeRef?
    guard AXUIElementCopyAttributeValue(el, attr as CFString, &v) == .success, let v else { return "" }
    if let s = v as? String { return s }
    if let n = v as? NSNumber { return n.stringValue }
    return ""
}
func frame(_ el: AXUIElement) -> CGRect? {
    var pv: CFTypeRef?, sv: CFTypeRef?
    guard AXUIElementCopyAttributeValue(el, kAXPositionAttribute as CFString, &pv) == .success,
          AXUIElementCopyAttributeValue(el, kAXSizeAttribute as CFString, &sv) == .success else { return nil }
    var pos = CGPoint.zero, size = CGSize.zero
    AXValueGetValue(pv as! AXValue, .cgPoint, &pos)
    AXValueGetValue(sv as! AXValue, .cgSize, &size)
    return CGRect(origin: pos, size: size)
}
func parent(_ el: AXUIElement) -> AXUIElement? {
    var v: CFTypeRef?
    guard AXUIElementCopyAttributeValue(el, kAXParentAttribute as CFString, &v) == .success, let v else { return nil }
    return (v as! AXUIElement)
}
func children(_ el: AXUIElement) -> [AXUIElement] {
    var v: CFTypeRef?
    guard AXUIElementCopyAttributeValue(el, kAXChildrenAttribute as CFString, &v) == .success, let arr = v as? [AXUIElement] else { return [] }
    return arr
}

let actionable: Set<String> = [
    "AXButton", "AXLink", "AXCheckBox", "AXRadioButton", "AXMenuItem", "AXMenuButton", "AXPopUpButton",
    "AXTextField", "AXTextArea", "AXSearchField", "AXComboBox", "AXTab", "AXSlider", "AXDisclosureTriangle",
    "AXCell", "AXRow", "AXMenuBarItem", "AXIncrementor", "AXSegmentedControl", "AXToggle", "AXSwitch",
]

// Text an element is known by (own attributes + a little of its subtree, for icon buttons with labels inside).
func text(_ el: AXUIElement, depth: Int = 0) -> String {
    var t = [kAXTitleAttribute, kAXDescriptionAttribute, kAXValueAttribute, kAXHelpAttribute, "AXPlaceholderValue", kAXRoleDescriptionAttribute]
        .map { str(el, $0 as String) }
        .joined(separator: " ")
    if depth < 2 { for c in children(el).prefix(8) { t += " " + text(c, depth: depth + 1) } }
    return t
}

func norm(_ s: String) -> String {
    s.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: Locale(identifier: "tr_TR")).lowercased()
}
let labelWords = norm(label).split(whereSeparator: { !$0.isLetter && !$0.isNumber }).map(String.init).filter { $0.count >= 2 }

func matchScore(_ t: String) -> Double {
    guard !labelWords.isEmpty else { return 0 }
    let hay = norm(t)
    var hit = 0.0
    for w in labelWords {
        if hay.contains(w) { hit += 1 }
        else if w.count >= 5, hay.contains(String(w.prefix(w.count - 2))) { hit += 0.6 } // Turkish suffixes: beğen/beğenin
    }
    return hit / Double(labelWords.count)
}

// Toggle-ish state, same vocabulary as stajyer-watch: on/off, selected, expanded/collapsed.
func state(_ el: AXUIElement) -> String {
    let role = str(el, kAXRoleAttribute as String)
    var s: [String] = []
    let sub = str(el, kAXSubroleAttribute as String)
    if ["AXCheckBox", "AXRadioButton", "AXSwitch", "AXToggle"].contains(role) || sub == "AXToggle" || sub == "AXToggleButton" {
        let v = str(el, kAXValueAttribute as String)
        if v == "1" { s.append("on") } else if v == "0" || (v.isEmpty && sub == "AXToggleButton") { s.append("off") }
    }
    var pv: CFTypeRef?
    if AXUIElementCopyAttributeValue(el, "AXPressed" as CFString, &pv) == .success, let b = pv as? Bool { s.append(b ? "on" : "off") }
    return s.joined(separator: ",")
}

struct Cand { let el: AXUIElement; let rect: CGRect; let role: String; let title: String; let match: Double; let dist: Double }

func distance(_ r: CGRect, _ p: CGPoint) -> Double {
    let dx = max(r.minX - p.x, 0, p.x - r.maxX)
    let dy = max(r.minY - p.y, 0, p.y - r.maxY)
    return Double(hypot(dx, dy))
}

// ---- sample around the point; climb to the nearest actionable ancestor
var seen = Set<String>()
var cands: [Cand] = []
let deadline = Date().addingTimeInterval(0.6)
let radius = 90.0, step = 15.0
var offsets: [(Double, Double)] = [(0, 0)]
var r = step
while r <= radius {
    var a = 0.0
    while a < 360 {
        offsets.append((cos(a * .pi / 180) * r, sin(a * .pi / 180) * r))
        a += 360 / max(8, (r / step) * 8)
    }
    r += step
}
for (dx, dy) in offsets {
    if Date() > deadline { break }
    var hit: AXUIElement?
    guard AXUIElementCopyElementAtPosition(app, Float(px + dx), Float(py + dy), &hit) == .success, var el = hit else { continue }
    var chosen: AXUIElement? = nil
    for _ in 0..<6 {
        let role = str(el, kAXRoleAttribute as String)
        if actionable.contains(role) { chosen = el; break }
        guard let p = parent(el) else { break }
        el = p
    }
    guard let c = chosen, let rect = frame(c), rect.width >= 4, rect.height >= 4 else { continue }
    let key = "\(Int(rect.minX)),\(Int(rect.minY)),\(Int(rect.width)),\(Int(rect.height))"
    if seen.contains(key) { continue }
    seen.insert(key)
    let t = text(c)
    cands.append(Cand(el: c, rect: rect, role: str(c, kAXRoleAttribute as String), title: String(t.trimmingCharacters(in: .whitespacesAndNewlines).prefix(80)), match: matchScore(t), dist: distance(rect, point)))
}

// Prefer a label match close by; otherwise the reasonably sized control right at the point.
func score(_ c: Cand) -> Double {
    let area = Double(c.rect.width * c.rect.height)
    return c.match * 100 - c.dist * 0.6 - (area > 250_000 ? 60 : 0)
}
let labelled = cands.filter { $0.match >= 0.5 }.sorted { score($0) > score($1) }
let atPoint = cands.filter { $0.dist == 0 && Double($0.rect.width * $0.rect.height) < 250_000 }.sorted { $0.rect.width * $0.rect.height < $1.rect.width * $1.rect.height }
guard let best = labelled.first ?? atPoint.first else { out(["ok": false, "reason": "no-element", "candidates": cands.count]) }
var debugAttrs: [String: String] = [:]
if CommandLine.arguments.contains("--debug") {
    var names: CFArray?
    if AXUIElementCopyAttributeNames(best.el, &names) == .success, let names = names as? [String] {
        for n in names {
            var v: CFTypeRef?
            if AXUIElementCopyAttributeValue(best.el, n as CFString, &v) == .success, let v {
                let d = String(describing: v)
                if d.count < 120 { debugAttrs[n] = d }
            }
        }
    }
}
out([
    "attrs": debugAttrs,
    "ok": true, "x": Double(best.rect.midX), "y": Double(best.rect.midY), "w": Double(best.rect.width), "h": Double(best.rect.height),
    "role": best.role, "title": best.title, "match": best.match, "pid": Int(pid), "candidates": cands.count, "state": state(best.el),
])
