// stajyer-watch: deterministic activity timeline from macOS itself (no AI, no screenshots).
//
// Emits one JSON object per line on stdout:
//   {"type":"app","app":"Google Chrome","pid":123,"t":…}
//   {"type":"window","app":"…","title":"…","t":…}
//   {"type":"url","app":"…","url":"https://…","t":…}
//   {"type":"click","app":"…","role":"AXButton","name":"…","state":"off","x":…,"y":…,"w":…,"h":…,"t":…}
//   {"type":"state","app":"…","name":"…","from":"off","to":"on","x":…,"y":…,"w":…,"h":…,"t":…}
//   {"type":"focus","app":"…","role":"AXTextField","name":"Ara","t":…}
// Never records typed text or field contents; ignores Stajyer's own windows.
// Needs Accessibility (element info) and Input Monitoring (clicks). Exits when stdin closes.

import Cocoa
import ApplicationServices

setvbuf(stdout, nil, _IOLBF, 0)
let ownPid = getppid()

func emit(_ d: [String: Any]) {
    var e = d
    e["t"] = Int(Date().timeIntervalSince1970 * 1000)
    if let data = try? JSONSerialization.data(withJSONObject: e), let s = String(data: data, encoding: .utf8) {
        print(s)
        fflush(stdout)
    }
}

Thread.detachNewThread {
    while readLine() != nil {}
    exit(0)
}

guard AXIsProcessTrusted() else {
    emit(["type": "error", "reason": "not-trusted"])
    exit(0)
}

// ---------------------------------------------------------------- AX helpers

func attr(_ el: AXUIElement, _ name: String) -> CFTypeRef? {
    var v: CFTypeRef?
    return AXUIElementCopyAttributeValue(el, name as CFString, &v) == .success ? v : nil
}
func str(_ el: AXUIElement, _ name: String) -> String {
    guard let v = attr(el, name) else { return "" }
    if let s = v as? String { return s }
    if let n = v as? NSNumber { return n.stringValue }
    if CFGetTypeID(v) == CFURLGetTypeID() { return (v as! URL).absoluteString }
    return ""
}
func frame(_ el: AXUIElement) -> CGRect? {
    guard let pv = attr(el, kAXPositionAttribute as String), let sv = attr(el, kAXSizeAttribute as String) else { return nil }
    var p = CGPoint.zero, s = CGSize.zero
    AXValueGetValue(pv as! AXValue, .cgPoint, &p)
    AXValueGetValue(sv as! AXValue, .cgSize, &s)
    return CGRect(origin: p, size: s)
}
func parent(_ el: AXUIElement) -> AXUIElement? {
    guard let v = attr(el, kAXParentAttribute as String) else { return nil }
    return (v as! AXUIElement)
}
func children(_ el: AXUIElement) -> [AXUIElement] {
    (attr(el, kAXChildrenAttribute as String) as? [AXUIElement]) ?? []
}

let actionable: Set<String> = [
    "AXButton", "AXLink", "AXCheckBox", "AXRadioButton", "AXMenuItem", "AXMenuButton", "AXPopUpButton",
    "AXTextField", "AXTextArea", "AXSearchField", "AXComboBox", "AXTab", "AXSlider", "AXDisclosureTriangle",
    "AXCell", "AXRow", "AXMenuBarItem", "AXSegmentedControl", "AXSwitch", "AXToggle",
]
let textRoles: Set<String> = ["AXTextField", "AXTextArea", "AXSearchField", "AXComboBox", "AXSecureTextField"]

func name(_ el: AXUIElement, depth: Int = 0) -> String {
    let role = str(el, kAXRoleAttribute as String)
    var parts = [str(el, kAXTitleAttribute as String), str(el, kAXDescriptionAttribute as String)]
    if !textRoles.contains(role) { parts.append(str(el, kAXValueAttribute as String)) } // never field contents
    if textRoles.contains(role) { parts.append(str(el, "AXPlaceholderValue")) }
    var n = parts.filter { !$0.isEmpty && $0 != "0" && $0 != "1" }.joined(separator: " ")
    if n.isEmpty && depth < 2 {
        n = children(el).prefix(6).map { name($0, depth: depth + 1) }.filter { !$0.isEmpty }.joined(separator: " ")
    }
    return String(n.replacingOccurrences(of: "\n", with: " ").prefix(90))
}

// Toggle-ish state: "on"/"off" (checkboxes, toggle buttons, switches), "selected", "expanded"/"collapsed".
func state(_ el: AXUIElement) -> String {
    let role = str(el, kAXRoleAttribute as String)
    var s: [String] = []
    let sub = str(el, kAXSubroleAttribute as String)
    if ["AXCheckBox", "AXRadioButton", "AXSwitch", "AXToggle"].contains(role) || sub == "AXToggle" || sub == "AXToggleButton" {
        let v = str(el, kAXValueAttribute as String)
        if v == "1" { s.append("on") } else if v == "0" || (v.isEmpty && sub == "AXToggleButton") { s.append("off") } else if v == "2" { s.append("mixed") }
    }
    if let pressed = attr(el, "AXPressed") as? Bool { s.append(pressed ? "on" : "off") }
    if let sel = attr(el, kAXSelectedAttribute as String) as? Bool, sel { s.append("selected") }
    if let exp = attr(el, kAXExpandedAttribute as String) as? Bool { s.append(exp ? "expanded" : "collapsed") }
    if let en = attr(el, kAXEnabledAttribute as String) as? Bool, !en { s.append("disabled") }
    return s.joined(separator: ",")
}

func actionableAncestor(_ start: AXUIElement) -> AXUIElement? {
    var el = start
    for _ in 0..<7 {
        if actionable.contains(str(el, kAXRoleAttribute as String)) { return el }
        guard let p = parent(el) else { return nil }
        el = p
    }
    return nil
}

func appName(_ pid: pid_t) -> String {
    NSRunningApplication(processIdentifier: pid)?.localizedName ?? "pid \(pid)"
}

func frameDict(_ r: CGRect?) -> [String: Any] {
    guard let r else { return [:] }
    return ["x": Int(r.midX), "y": Int(r.midY), "w": Int(r.width), "h": Int(r.height)]
}

func pidUnder(_ p: CGPoint) -> pid_t? {
    guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { return nil }
    for w in list {
        guard let pid = w[kCGWindowOwnerPID as String] as? pid_t,
              let b = w[kCGWindowBounds as String] as? [String: CGFloat] else { continue }
        let layer = w[kCGWindowLayer as String] as? Int ?? 0
        let r = CGRect(x: b["X"] ?? 0, y: b["Y"] ?? 0, width: b["Width"] ?? 0, height: b["Height"] ?? 0)
        guard r.contains(p) else { continue }
        if pid == ownPid { return pid } // a click on Stajyer itself
        if layer != 0 { continue }
        return pid
    }
    return nil
}

// ---------------------------------------------------------------- front app, window, URL

var frontPid: pid_t = 0
var observer: AXObserver?
var lastTitle = ""
var lastURL = ""

func focusedWindow(_ pid: pid_t) -> AXUIElement? {
    let app = AXUIElementCreateApplication(pid)
    guard let w = attr(app, kAXFocusedWindowAttribute as String) else { return nil }
    return (w as! AXUIElement)
}

// Browser address: AXURL of the web area (Chromium, Safari), found breadth-first.
func webURL(_ win: AXUIElement) -> String {
    var queue = [win]
    var seen = 0
    while !queue.isEmpty && seen < 400 {
        let el = queue.removeFirst()
        seen += 1
        if str(el, kAXRoleAttribute as String) == "AXWebArea" {
            let u = str(el, "AXURL")
            if !u.isEmpty { return u }
        }
        queue.append(contentsOf: children(el).prefix(30))
    }
    return ""
}

func checkWindow() {
    guard frontPid != 0, frontPid != ownPid, let win = focusedWindow(frontPid) else { return }
    let title = str(win, kAXTitleAttribute as String)
    if title != lastTitle {
        lastTitle = title
        emit(["type": "window", "app": appName(frontPid), "title": String(title.prefix(120))])
    }
    let url = webURL(win)
    if !url.isEmpty && url != lastURL {
        lastURL = url
        emit(["type": "url", "app": appName(frontPid), "url": String(url.prefix(300))])
    }
}

let axCallback: AXObserverCallback = { _, element, notification, _ in
    let n = notification as String
    if n == kAXFocusedUIElementChangedNotification as String {
        let role = str(element, kAXRoleAttribute as String)
        if textRoles.contains(role) {
            emit(["type": "focus", "app": appName(frontPid), "role": role, "name": name(element)])
        }
    } else {
        checkWindow()
    }
}

func watch(_ pid: pid_t) {
    if let o = observer { CFRunLoopRemoveSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(o), .defaultMode) }
    observer = nil
    frontPid = pid
    guard pid != ownPid else { return }
    let app = AXUIElementCreateApplication(pid)
    AXUIElementSetAttributeValue(app, "AXManualAccessibility" as CFString, kCFBooleanTrue)
    var o: AXObserver?
    guard AXObserverCreate(pid, axCallback, &o) == .success, let o else { return }
    for n in [kAXFocusedWindowChangedNotification, kAXTitleChangedNotification, kAXFocusedUIElementChangedNotification, kAXMainWindowChangedNotification] {
        AXObserverAddNotification(o, app, n as CFString, nil)
    }
    CFRunLoopAddSource(CFRunLoopGetMain(), AXObserverGetRunLoopSource(o), .defaultMode)
    observer = o
    lastTitle = ""
    checkWindow()
}

NSWorkspace.shared.notificationCenter.addObserver(forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main) { note in
    guard let app = note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication else { return }
    if app.processIdentifier != ownPid { emit(["type": "app", "app": app.localizedName ?? "?", "pid": Int(app.processIdentifier)]) }
    watch(app.processIdentifier)
}
if let front = NSWorkspace.shared.frontmostApplication { watch(front.processIdentifier) }
// Titles and URLs of web apps change without notifications often enough; poll lightly.
Timer.scheduledTimer(withTimeInterval: 1.0, repeats: true) { _ in checkWindow() }

// ---------------------------------------------------------------- clicks → element + resulting state

func onClick(_ p: CGPoint) {
    guard let pid = pidUnder(p), pid != ownPid else { return }
    let app = AXUIElementCreateApplication(pid)
    AXUIElementSetMessagingTimeout(app, 0.25)
    var hit: AXUIElement?
    guard AXUIElementCopyElementAtPosition(app, Float(p.x), Float(p.y), &hit) == .success, let h = hit,
          let el = actionableAncestor(h) else { return }
    let role = str(el, kAXRoleAttribute as String)
    let before = state(el)
    let nm = name(el)
    let fr = frame(el)
    var e: [String: Any] = ["type": "click", "app": appName(pid), "role": role, "name": nm, "state": before]
    e.merge(frameDict(fr)) { a, _ in a }
    emit(e)
    // Read the control again once the app has reacted.
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.7) {
        let after = state(el)
        if after != before {
            var s: [String: Any] = ["type": "state", "app": appName(pid), "role": role, "name": nm, "from": before, "to": after]
            s.merge(frameDict(frame(el) ?? fr)) { a, _ in a }
            emit(s)
        }
    }
}

let tapCallback: CGEventTapCallBack = { _, type, event, _ in
    if type == .leftMouseDown {
        let p = event.location
        DispatchQueue.main.async { onClick(p) }
    } else if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
        if let t = clickTap { CGEvent.tapEnable(tap: t, enable: true) }
    }
    return Unmanaged.passUnretained(event)
}
var clickTap: CFMachPort? = nil
if let t = CGEvent.tapCreate(tap: .cgSessionEventTap, place: .tailAppendEventTap, options: .listenOnly,
                             eventsOfInterest: CGEventMask(1 << CGEventType.leftMouseDown.rawValue), callback: tapCallback, userInfo: nil) {
    clickTap = t
    CFRunLoopAddSource(CFRunLoopGetMain(), CFMachPortCreateRunLoopSource(kCFAllocatorDefault, t, 0), .commonModes)
    CGEvent.tapEnable(tap: t, enable: true)
} else {
    emit(["type": "error", "reason": "no-click-tap"])
}

emit(["type": "ready"])
NSApplication.shared.setActivationPolicy(.prohibited)
CFRunLoopRun()
