// stajyer-keys: listens (read-only) for a lone tap of a modifier key and prints it.
//
// A "tap" = the modifier goes down and up again within 400 ms with no other key,
// modifier or mouse button in between, so Ctrl+C, Fn+F5 etc. never count.
//
// Output (one per line): "ready", "permission:missing", and for a modifier pressed on its own:
//   "down:<key>:<side>"  pressed      "up:<key>:<side>"  released
//   "dirty:<key>:<side>" another key/modifier/mouse used while held (not a lone press anymore)
//   "tap:<key>:<side>"   pressed and released quickly with nothing else in between
// where key = control | option | command | shift | fn and side = left | right.
// Exits when stdin closes (parent quit). Needs Input Monitoring permission.

import Cocoa
import CoreGraphics

setvbuf(stdout, nil, _IOLBF, 0)

func emit(_ s: String) {
    print(s)
    fflush(stdout)
}

let tapMaxSeconds = 0.4
let debug = ProcessInfo.processInfo.environment["STAJYER_KEYS_DEBUG"] == "1"

var downKey: String? = nil // "control:left" etc.
var downAt: TimeInterval = 0
var dirty = false
var tap: CFMachPort? = nil

// keycode -> (key, side, flag)
let modifierKeys: [Int64: (String, String, CGEventFlags)] = [
    59: ("control", "left", .maskControl), 62: ("control", "right", .maskControl),
    58: ("option", "left", .maskAlternate), 61: ("option", "right", .maskAlternate),
    55: ("command", "left", .maskCommand), 54: ("command", "right", .maskCommand),
    56: ("shift", "left", .maskShift), 60: ("shift", "right", .maskShift),
    63: ("fn", "left", .maskSecondaryFn),
]
let allModifiers: CGEventFlags = [.maskControl, .maskAlternate, .maskCommand, .maskShift]

func markDirty() {
    if let k = downKey, !dirty { emit("dirty:\(k)") }
    dirty = true
}

let callback: CGEventTapCallBack = { _, type, event, _ in
    switch type {
    case .tapDisabledByTimeout, .tapDisabledByUserInput:
        if let t = tap { CGEvent.tapEnable(tap: t, enable: true) }
    case .flagsChanged:
        let flags = event.flags
        let code = event.getIntegerValueField(.keyboardEventKeycode)
        if debug { emit("debug:flags:\(code):\(flags.rawValue)") }
        let now = Date().timeIntervalSince1970
        if let (key, side, flag) = modifierKeys[code] {
            let name = "\(key):\(side)"
            if flags.contains(flag) {
                // Only this modifier may be held (fn is ignored as an "other" flag: arrows set it).
                if downKey == nil && flags.intersection(allModifiers).subtracting(flag).isEmpty {
                    downKey = name
                    downAt = now
                    dirty = false
                    emit("down:\(name)")
                } else {
                    markDirty()
                }
            } else if downKey == name {
                emit("up:\(name)")
                if !dirty && now - downAt <= tapMaxSeconds { emit("tap:\(name)") }
                downKey = nil
            }
        } else {
            markDirty() // another modifier changed while ours was held
        }
    default:
        markDirty() // key or mouse while the modifier was held
    }
    return Unmanaged.passUnretained(event)
}

let types: [CGEventType] = [.flagsChanged, .keyDown, .leftMouseDown, .rightMouseDown, .otherMouseDown, .scrollWheel]
let mask = types.reduce(CGEventMask(0)) { $0 | (CGEventMask(1) << CGEventMask($1.rawValue)) }

func install() -> Bool {
    guard let t = CGEvent.tapCreate(tap: .cgSessionEventTap, place: .headInsertEventTap, options: .listenOnly,
                                    eventsOfInterest: mask, callback: callback, userInfo: nil) else { return false }
    tap = t
    let src = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, t, 0)
    CFRunLoopAddSource(CFRunLoopGetMain(), src, .commonModes)
    CGEvent.tapEnable(tap: t, enable: true)
    return true
}

// Quit with the parent.
Thread.detachNewThread {
    while readLine() != nil {}
    exit(0)
}

func start() {
    if install() { emit("ready") } else { emit("error:tap") }
}

if CGPreflightListenEventAccess() {
    start()
} else {
    emit("permission:missing")
    CGRequestListenEventAccess()
    // Wait until the user grants Input Monitoring, then start listening.
    Timer.scheduledTimer(withTimeInterval: 1.5, repeats: true) { timer in
        if CGPreflightListenEventAccess() {
            timer.invalidate()
            start()
        }
    }
}

CFRunLoopRun()
