// Abbreviations in any app, and a shortcut that sends selected text to the shore.
// Off until the person turns it on. Remembers nothing except the few letters typed right after two semicolons.
import AppKit
import Carbon.HIToolbox

// The part that decides. Letters are forgotten the moment they cannot become an abbreviation.
struct Shorthand {
    var keys: [String: String] = [:]; private(set) var held = ""
    mutating func reset() { held = "" }
    // Returns the id that matched and how many typed characters to take away.
    mutating func type(_ s: String) -> (String, Int)? {
        if s == "\u{7f}" || s == "\u{8}" { if !held.isEmpty { held.removeLast() }; return nil }
        guard s.count == 1, let c = s.first else { held = ""; return nil }
        if c == ";" { held = held == ";" || held == ";;" ? ";;" : ";"; return nil }
        if held.hasPrefix(";;") {
            if (c.isLetter || c.isNumber || c == "-"), held.count < 26 { held.append(c); let k = String(held.dropFirst(2)).lowercased(); if let id = keys[k], !keys.keys.contains(where: { $0 != k && $0.hasPrefix(k) }) { let n = held.count; held = ""; return (id, n) }; return nil }
            if c == " ", let id = keys[String(held.dropFirst(2)).lowercased()] { let n = held.count + 1; held = ""; return (id, n) }
        }
        held = ""; return nil
    }
}

final class Typist {
    let lib: Library, summon: Summon, catcher: Catcher; private var watch: [Any] = [], short = Shorthand(), rev = -1, ref: EventHotKeyRef?, handler: EventHandlerRef?; static var grab: (() -> Void)?
    static let private_ = ["com.1password.1password", "com.agilebits.onepassword7", "com.bitwarden.desktop", "com.apple.keychainaccess", "com.apple.Passwords", "org.keepassxc.keepassxc", "com.dashlane.dashlanephonefinal", "com.lastpass.LastPass", "com.apple.loginwindow", "com.apple.SecurityAgent"]
    init(_ l: Library, _ s: Summon, _ c: Catcher) { lib = l; summon = s; catcher = c; Typist.grab = { [weak self] in self?.grabSelection() }; Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [weak self] _ in self?.sync() } }
    private var prefs: [String: Any] { catcher.prefs }
    private var mode: String { prefs["abbr"] as? String ?? "off" }
    var allowed: Bool { AXIsProcessTrusted() }

    // Follows the settings. With abbreviations off there is no listener at all.
    func sync() {
        guard lib.rev != rev || watch.isEmpty == (mode != "off" && allowed) else { return }; rev = lib.rev
        var k: [String: String] = [:]; for kind in ["prompts", "bits"] { for any in (lib.data[kind] as? [String: Any] ?? [:]).values { if let p = any as? [String: Any], p["deleted"] as? Bool != true, p["trashed"] as? Bool != true, let a = p["abbr"] as? String, !a.isEmpty, let i = p["id"] as? String { k[a.lowercased()] = i } } }; short.keys = k
        let want = mode != "off" && allowed && !k.isEmpty
        if want, watch.isEmpty { if let a = NSEvent.addGlobalMonitorForEvents(matching: .keyDown, handler: { [weak self] in self?.key($0) }) { watch.append(a) }; if let b = NSEvent.addGlobalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown], handler: { [weak self] _ in self?.short.reset() }) { watch.append(b) } }
        if !want, !watch.isEmpty { watch.forEach(NSEvent.removeMonitor); watch = []; short.reset() }
        let g = prefs["grab"] as? Bool == true; if g, ref == nil {
            if handler == nil { var t = EventTypeSpec(eventClass: OSType(kEventClassKeyboard), eventKind: UInt32(kEventHotKeyPressed)); InstallEventHandler(GetApplicationEventTarget(), { next, e, _ in var h = EventHotKeyID(); GetEventParameter(e, EventParamName(kEventParamDirectObject), EventParamType(typeEventHotKeyID), nil, MemoryLayout<EventHotKeyID>.size, nil, &h); if h.id == 2 { DispatchQueue.main.async { Typist.grab?() }; return noErr }; return CallNextEventHandler(next, e) }, 1, &t, nil, &handler) }
            RegisterEventHotKey(UInt32(kVK_ANSI_M), UInt32(optionKey | shiftKey), EventHotKeyID(signature: 0x4D4F4F4E, id: 2), GetApplicationEventTarget(), 0, &ref) }
        if !g, let r = ref { UnregisterEventHotKey(r); ref = nil }
    }
    private var hidden: Bool { // password fields and password apps are never read or typed into
        if IsSecureEventInputEnabled() { return true }; if let b = NSWorkspace.shared.frontmostApplication?.bundleIdentifier, Typist.private_.contains(b) { return true }
        guard let f = focused else { return false }; var v: CFTypeRef?; AXUIElementCopyAttributeValue(f, kAXSubroleAttribute as CFString, &v); return v as? String == kAXSecureTextFieldSubrole as String
    }
    private var focused: AXUIElement? { var v: CFTypeRef?; guard AXUIElementCopyAttributeValue(AXUIElementCreateSystemWide(), kAXFocusedUIElementAttribute as CFString, &v) == .success, let v, CFGetTypeID(v) == AXUIElementGetTypeID() else { return nil }; return (v as! AXUIElement) }
    private func key(_ e: NSEvent) {
        guard e.modifierFlags.intersection([.command, .control]).isEmpty else { return short.reset() }; let s = e.characters ?? ""
        if short.held.isEmpty, s != ";" { return }; if IsSecureEventInputEnabled() { return short.reset() }
        guard let (id, n) = short.type(s) else { return }; guard !hidden else { return }
        for kind in ["prompts", "bits"] { guard let p = (lib.data[kind] as? [String: Any])?[id] as? [String: Any] else { continue }; let t = p[kind == "bits" ? "text" : "body"] as? String ?? ""
            press(CGKeyCode(kVK_Delete), times: n); let blank = t.range(of: "\\{\\{[^{}\n]+\\}\\}|\\[\\[[^\\[\\]\n]+\\]\\]", options: .regularExpression) != nil
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.08) { if kind == "prompts", blank || self.mode == "ask" { self.summon.show(["id": id, "into": "1"]) } else { self.insert(t) } }; return }
    }
    private func press(_ k: CGKeyCode, _ f: CGEventFlags = [], times: Int = 1) { let s = CGEventSource(stateID: .privateState); for _ in 0..<times { for down in [true, false] { let e = CGEvent(keyboardEventSource: s, virtualKey: k, keyDown: down); e?.flags = f; e?.post(tap: .cghidEventTap) } } }
    // Borrows the clipboard for a moment and gives back what was there.
    private func borrow(_ use: () -> Void, _ then: @escaping (NSPasteboard) -> Void, _ wait: Double) { let b = NSPasteboard.general, was = (b.pasteboardItems ?? []).map { i in let c = NSPasteboardItem(); for t in i.types { if let d = i.data(forType: t) { c.setData(d, forType: t) } }; return c }; use(); let n = b.changeCount; DispatchQueue.main.asyncAfter(deadline: .now() + wait) { then(b); if b.changeCount <= n + 1 { b.clearContents(); b.writeObjects(was) } } }
    func insert(_ t: String) { guard allowed, !hidden else { return Handoff.copy(t) }; borrow({ let b = NSPasteboard.general, i = NSPasteboardItem(); i.setString(t, forType: .string); i.setString("", forType: .init("org.nspasteboard.TransientType")); b.clearContents(); b.writeObjects([i]); press(CGKeyCode(kVK_ANSI_V), .maskCommand) }, { _ in }, 0.7) }

    // Selected text in the app in front becomes a bottle.
    func grabSelection() {
        let app = NSWorkspace.shared.frontmostApplication?.localizedName ?? ""; guard allowed else { return ask() }; guard !hidden else { return }
        var v: CFTypeRef?; if let f = focused { AXUIElementCopyAttributeValue(f, kAXSelectedTextAttribute as CFString, &v) }
        if let t = v as? String, !t.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { return send(t, app) }
        let before = NSPasteboard.general.changeCount; borrow({ press(CGKeyCode(kVK_ANSI_C), .maskCommand) }, { b in guard b.changeCount != before, let t = b.string(forType: .string) else { return }; self.send(t, app) }, 0.35)
    }
    func send(_ t: String, _ from: String) { let clean = t.trimmingCharacters(in: .whitespacesAndNewlines); guard !clean.isEmpty else { return }; let first = clean.split(separator: "\n").first.map(String.init) ?? ""; do { let r = try catcher.take(["cid": newId(), "title": first.count > 56 ? String(first.prefix(54)) + "…" : first, "body": clean, "source": ["title": from, "site": ""]], from: from.isEmpty ? "another app" : from); summon.show(["sent": r["dup"] as? Bool == true ? "Already on your shore." : "Sent to your shore.", "id": "", "seed": r["id"] as? String ?? ""]) } catch Runner.Trouble.say(let m) { summon.show(["sent": m]) } catch { summon.show(["sent": error.localizedDescription]) } }
    func ask() { _ = AXIsProcessTrustedWithOptions([kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary) }
}
