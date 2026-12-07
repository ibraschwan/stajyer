// halo-keys: listens (read-only) for a lone tap of Control or Fn and prints it.
//
// A "tap" = the modifier goes down and up again within 400 ms with no other key,
// modifier or mouse button in between, so Ctrl+C, Fn+F5 etc. never count.
//
// Output (one per line): "ready", "permission:missing", "tap:control", "tap:fn".
// Exits when stdin closes (parent quit). Needs Input Monitoring permission.

import Cocoa
import CoreGraphics

setvbuf(stdout, nil, _IOLBF, 0)

func emit(_ s: String) {
    print(s)
    fflush(stdout)
}

let tapMaxSeconds = 0.4
let otherModifiers: CGEventFlags = [.maskCommand, .maskShift, .maskAlternate]

var downKey: String? = nil
var downAt: TimeInterval = 0
var dirty = false
var tap: CFMachPort? = nil

func keyName(_ keycode: Int64) -> String? {
    switch keycode {
    case 59, 62: return "control" // left / right control
    case 63: return "fn"          // fn / globe
    default: return nil
    }
}

func isDown(_ name: String, _ flags: CGEventFlags) -> Bool {
    name == "control" ? flags.contains(.maskControl) : flags.contains(.maskSecondaryFn)
}

let callback: CGEventTapCallBack = { _, type, event, _ in
    switch type {
    case .tapDisabledByTimeout, .tapDisabledByUserInput:
        if let t = tap { CGEvent.tapEnable(tap: t, enable: true) }
    case .flagsChanged:
        let flags = event.flags
        let code = event.getIntegerValueField(.keyboardEventKeycode)
        let now = Date().timeIntervalSince1970
        if let name = keyName(code) {
            if isDown(name, flags) {
                if downKey == nil && flags.intersection(otherModifiers).isEmpty {
                    downKey = name
                    downAt = now
                    dirty = false
                } else {
                    dirty = true
                }
            } else if downKey == name {
                if !dirty && now - downAt <= tapMaxSeconds { emit("tap:\(name)") }
                downKey = nil
            }
        } else {
            dirty = true // another modifier changed while ours was held
        }
    default:
        dirty = true // key or mouse while the modifier was held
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
