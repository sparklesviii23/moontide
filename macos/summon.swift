// The little window that appears from anywhere, its shortcut, and the right-click Services.
import AppKit
import Carbon.HIToolbox
import WebKit

final class KeyPanel: NSPanel { override var canBecomeKey: Bool { true } }

final class HotKey {
    struct Choice { let name: String, key: Int, mods: Int }
    static let choices = [Choice(name: "⌥ Space", key: kVK_Space, mods: optionKey), Choice(name: "⌃⌥ Space", key: kVK_Space, mods: controlKey | optionKey), Choice(name: "⌥⌘ M", key: kVK_ANSI_M, mods: optionKey | cmdKey), Choice(name: "Off", key: 0, mods: 0)]
    private var ref: EventHotKeyRef?, handler: EventHandlerRef?; static var fire: (() -> Void)?
    private(set) var current = 0
    init() { var t = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed)); InstallEventHandler(GetApplicationEventTarget(), { _, _, _ in DispatchQueue.main.async { HotKey.fire?() }; return noErr }, 1, &t, nil, &handler) }
    @discardableResult func use(_ i: Int) -> Bool {
        if let ref { UnregisterEventHotKey(ref) }; ref = nil; current = i; let c = HotKey.choices[i]; if c.mods == 0 { return true }
        return RegisterEventHotKey(UInt32(c.key), UInt32(c.mods), EventHotKeyID(signature: 0x4D4F4F4E, id: 1), GetApplicationEventTarget(), 0, &ref) == noErr
    }
}

final class Summon: NSObject, NSWindowDelegate, WKNavigationDelegate {
    private var panel: KeyPanel?, pending: String?
    private(set) var web: WKWebView?
    let make: () -> WKWebViewConfiguration, page: () -> URL
    init(_ m: @escaping () -> WKWebViewConfiguration, _ p: @escaping () -> URL) { make = m; page = p }
    private var clip: String { // password managers mark what they copy; leave that alone
        let b = NSPasteboard.general, t = b.types ?? []; if t.contains(where: { $0.rawValue == "org.nspasteboard.ConcealedType" || $0.rawValue == "org.nspasteboard.TransientType" }) { return "" }
        let s = b.string(forType: .string) ?? ""; return s.count < 200_000 ? s : ""
    }
    func toggle() { if panel?.isVisible == true { hide() } else { show([:]) } }
    func show(_ what: [String: String]) {
        var o = what; o["clip"] = clip; guard let d = try? JSONSerialization.data(withJSONObject: o) else { return }; let js = "MT.summon(\(String(decoding: d, as: UTF8.self)))"
        if panel == nil {
            let p = KeyPanel(contentRect: NSRect(x: 0, y: 0, width: 660, height: 420), styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
            p.level = .floating; p.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .transient]; p.isOpaque = false; p.backgroundColor = .clear; p.hasShadow = false; p.hidesOnDeactivate = false; p.isReleasedWhenClosed = false; p.delegate = self; p.animationBehavior = .none
            let v = WKWebView(frame: p.contentLayoutRect, configuration: make()); v.setValue(false, forKey: "drawsBackground"); v.navigationDelegate = self; v.autoresizingMask = [.width, .height]; p.contentView = v; panel = p; web = v; pending = js; v.load(URLRequest(url: page()))
        } else if pending == nil { web?.evaluateJavaScript(js) } else { pending = js }
        place(height: panel!.frame.height); panel?.makeKeyAndOrderFront(nil); if let web { panel?.makeFirstResponder(web) }
    }
    func place(height: Double) {
        guard let p = panel else { return }; let at = NSEvent.mouseLocation, s = (p.isVisible ? p.screen : nil) ?? NSScreen.screens.first { NSMouseInRect(at, $0.frame, false) } ?? NSScreen.main!
        let f = s.visibleFrame, h = min(max(height, 90), f.height * 0.8), top = f.maxY - f.height * 0.17; p.setFrame(NSRect(x: (f.midX - 330).rounded(), y: (top - h).rounded(), width: 660, height: h.rounded()), display: true)
    }
    func webView(_ v: WKWebView, didFinish n: WKNavigation!) { if let js = pending { pending = nil; v.evaluateJavaScript(js) } }
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) { d(a.request.url?.host == "localhost" ? .allow : .cancel) }
    func windowDidResignKey(_ n: Notification) { if env["MOONTIDE_STAY"] == nil { hide() } }
    func hide() { panel?.orderOut(nil); web?.evaluateJavaScript("MT.rest && MT.rest()") }
}
