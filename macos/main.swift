// Moontide for macOS: a window onto the page in Resources/web, plus a small server on this Mac only,
// so the app and any browser share one library file.
import AppKit
import Network
import WebKit
import UniformTypeIdentifiers

let env = ProcessInfo.processInfo.environment
let basePort = UInt16(env["MOONTIDE_PORT"] ?? "") ?? 4747

final class Library {
    let dir: URL, file: URL
    private(set) var rev = 0
    private(set) var data: [String: Any] = ["version": 1, "folders": [String: Any](), "prompts": [String: Any]()]
    init() {
        dir = env["MOONTIDE_DATA"].map { URL(fileURLWithPath: $0) } ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Moontide")
        file = dir.appendingPathComponent("library.json")
        try? FileManager.default.createDirectory(at: dir.appendingPathComponent("backups"), withIntermediateDirectories: true)
        guard FileManager.default.fileExists(atPath: file.path) else { return }
        if load(file) { return }
        // Never write over a library that cannot be read: set it aside and use the newest good backup.
        try? FileManager.default.moveItem(at: file, to: dir.appendingPathComponent("library-unreadable-\(Int(Date().timeIntervalSince1970)).json"))
        for b in backups().reversed() where load(b) { try? write(data); break }
    }
    static func valid(_ o: Any?) -> [String: Any]? { guard let d = o as? [String: Any], d["folders"] is [String: Any], d["prompts"] is [String: Any] else { return nil }; return d }
    private func load(_ u: URL) -> Bool {
        guard let raw = try? Data(contentsOf: u), let o = try? JSONSerialization.jsonObject(with: raw) as? [String: Any], let d = Library.valid(o["data"]) else { return false }
        data = d; rev = o["rev"] as? Int ?? 1; return true
    }
    private func backups() -> [URL] { ((try? FileManager.default.contentsOfDirectory(at: dir.appendingPathComponent("backups"), includingPropertiesForKeys: nil)) ?? []).filter { $0.pathExtension == "json" }.sorted { $0.lastPathComponent < $1.lastPathComponent } }
    func write(_ d: [String: Any]) throws {
        let f = DateFormatter(); f.locale = Locale(identifier: "en_US_POSIX"); f.dateFormat = "yyyy-MM-dd"
        let copy = dir.appendingPathComponent("backups/library-\(f.string(from: Date())).json")
        if FileManager.default.fileExists(atPath: file.path), !FileManager.default.fileExists(atPath: copy.path) {
            try? FileManager.default.copyItem(at: file, to: copy)
            for old in backups().dropLast(30) { try? FileManager.default.removeItem(at: old) }
        }
        try JSONSerialization.data(withJSONObject: ["rev": rev + 1, "data": d], options: [.prettyPrinted, .sortedKeys]).write(to: file, options: .atomic)
        data = d; rev += 1
    }
}

final class Server {
    let lib: Library, web: URL, runner: Runner, meaning = Meaning(), media: Media, shelf: Shelf, door: Doorman, catcher: Catcher; var typist: Typist?
    private(set) var port = basePort
    private var listener: NWListener?, tries = 0
    var ready: (() -> Void)?, failed: (() -> Void)?
    init(_ l: Library, _ w: URL, _ r: Runner) { lib = l; web = w; runner = r; media = Media(l.dir); shelf = Shelf(l.dir); let m = media; r.picture = { m.file($0) }; door = Doorman(l.dir); catcher = Catcher(l, media) }
    func start() {
        let p = NWParameters.tcp; p.requiredInterfaceType = .loopback; p.allowLocalEndpointReuse = false
        guard let l = try? NWListener(using: p, on: NWEndpoint.Port(rawValue: port)!) else { return next() }
        listener = l
        l.newConnectionHandler = { [weak self] c in c.start(queue: .main); self?.read(c, Data()) }
        l.stateUpdateHandler = { [weak self] s in switch s { case .ready: self?.ready?(); self?.ready = nil; case .failed: l.cancel(); self?.next(); default: break } }
        l.start(queue: .main)
    }
    private func next() { tries += 1; if tries < 10 { port += 1; start() } else { failed?() } }
    private func read(_ c: NWConnection, _ got: Data) {
        c.receive(minimumIncompleteLength: 1, maximumLength: 1 << 20) { [weak self] d, _, end, err in
            guard let self else { return c.cancel() }
            var buf = got; if let d { buf.append(d) }
            if let head = buf.range(of: Data("\r\n\r\n".utf8)) {
                let lines = String(decoding: buf[..<head.lowerBound], as: UTF8.self).components(separatedBy: "\r\n"); var h: [String: String] = [:]
                for l in lines.dropFirst() { if let i = l.firstIndex(of: ":") { h[l[..<i].lowercased()] = l[l.index(after: i)...].trimmingCharacters(in: .whitespaces) } }
                let need = Int(h["content-length"] ?? "0") ?? 0; guard need >= 0, need <= 200 << 20 else { return c.cancel() }
                if buf.count - head.upperBound >= need { return self.answer(c, lines[0].components(separatedBy: " "), h, buf.subdata(in: head.upperBound..<(head.upperBound + need))) }
            } else if buf.count > 65536 { return c.cancel() }
            if end || err != nil { c.cancel() } else { self.read(c, buf) }
        }
    }
    private func send(_ c: NWConnection, _ code: String, _ type: String, _ body: Data, _ head: Bool = false, _ more: String = "") {
        let h = "HTTP/1.1 \(code)\r\nContent-Type: \(type)\r\nContent-Length: \(body.count)\r\n\(more.contains("Cache-Control") ? "" : "Cache-Control: no-cache\r\n")X-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nReferrer-Policy: strict-origin-when-cross-origin\r\nCross-Origin-Resource-Policy: same-origin\r\n\(more)Connection: close\r\n\r\n"
        c.send(content: Data(h.utf8) + (head ? Data() : body), contentContext: .finalMessage, isComplete: true, completion: .contentProcessed { _ in c.cancel() })
    }
    private func json(_ c: NWConnection, _ o: Any, _ code: String = "200 OK") { send(c, code, "application/json", (try? JSONSerialization.data(withJSONObject: o)) ?? Data("{}".utf8)) }
    private func agents(_ c: NWConnection, _ method: String, _ path: String, _ body: Data) {
        let b = (try? JSONSerialization.jsonObject(with: body)) as? [String: Any] ?? [:], parts = path.split(separator: "/").map(String.init)
        func attempt(_ f: () throws -> Run) { do { json(c, try f().json(full: true)) } catch Runner.Trouble.say(let m) { json(c, ["error": m], "409 Conflict") } catch { json(c, ["error": error.localizedDescription], "500 Internal Server Error") } }
        switch (method, parts.count, parts.count > 1 ? parts[1] : "") {
        case ("GET", 2, "agents"): return runner.look { self.json(c, ["ready": self.runner.ready, "models": self.runner.models]) }
        case ("GET", 2, "runs"): return json(c, ["rev": runner.rev, "runs": runner.runs.map { $0.json(full: false) }])
        case ("POST", 2, "runs"):
            guard let s = (b["steps"] as? [[String: Any]])?.map(Step.init), let first = s.first, !first.text.isEmpty else { return json(c, ["error": "There is nothing to run."], "400 Bad Request") }
            return attempt { try runner.start(first, thread: b["thread"] as? [[String: String]] ?? [], next: Array(s.dropFirst().prefix(7)), hidden: b["private"] as? Bool ?? false) }
        case ("POST", 2, "ocr"): guard let i = b["id"] as? String, let f = media.file(i), let d = try? Data(contentsOf: f) else { break }; return Media.words(d) { self.json(c, ["text": $0]) }
        case ("POST", 2, "alike"): guard let i = b["id"] as? String else { break }; let all = (lib.data["prompts"] as? [String: Any] ?? [:]).values.flatMap { (($0 as? [String: Any])?["media"] as? [[String: Any]] ?? []).compactMap { $0["id"] as? String } }; return media.alike(i, all) { self.json(c, ["ids": $0]) }
        case ("POST", 2, "pick"): return shelf.pick { self.json(c, ["files": $0]) }
        case ("POST", 2, "files"): return json(c, ["states": (b["files"] as? [[String: Any]] ?? []).prefix(60).map { shelf.state($0) }])
        case ("POST", 2, "filetext"): guard let f = b["file"] as? [String: Any], let u = shelf.url(f), let d = try? Data(contentsOf: u), d.count < 60 << 20 else { return json(c, ["error": "That file is missing."]) }
            if let t = Media.sniff(d), t.hasPrefix("image") { return json(c, ["pic": media.add(d)?["id"] ?? NSNull()]) }; return json(c, documentText(d, f["name"] as? String ?? u.lastPathComponent).map { ["text": String($0.prefix(300_000))] } ?? ["error": "Moontide cannot read that kind of file."])
        case ("POST", 2, "page"): guard let u = b["url"] as? String else { break }; return Page.read(u) { self.json(c, $0) }
        case ("POST", 2, "catch"): do { return json(c, try catcher.take(b, from: "Moontide")) } catch Runner.Trouble.say(let m) { return json(c, ["error": m], "409 Conflict") } catch { return json(c, ["error": error.localizedDescription], "500 Internal Server Error") }
        case ("POST", 2, "allow"): typist?.ask(); return json(c, ["ok": true])
        case ("GET", 2, "browsers"): return json(c, ["trusted": AXIsProcessTrusted(), "list": door.friends.map { ["name": $0.name, "since": $0.since] }])
        case ("POST", 2, "browsers"): if let s = b["forget"] as? Double { door.forget(s) }; return json(c, ["ok": true])
        case ("POST", 2, "open"): guard let a = b["agent"] as? String, let t = b["text"] as? String else { break }; return json(c, ["how": Handoff.open(a, t, go: b["go"] as? Bool ?? false)])
        case ("POST", 2, "meaning"): guard let q = b["q"] as? String else { break }; return meaning.near(String(q.prefix(400)), lib.data["prompts"] as? [String: Any] ?? [:]) { self.json(c, ["ids": $0]) }
        case (_, 3, "runs"), (_, 4, "runs"):
            guard let r = runner.find(parts[2]) else { return json(c, ["error": "That run is gone."], "404 Not Found") }
            switch (method, parts.count > 3 ? parts[3] : "") {
            case ("GET", ""): return json(c, r.json(full: true))
            case ("DELETE", ""): runner.remove(r); return json(c, ["ok": true])
            case ("POST", "stop"): runner.stop(r); return json(c, ["ok": true])
            case ("POST", "seen"): runner.see(r); return json(c, ["ok": true])
            case ("POST", "next"): return attempt { try runner.advance(r) }
            default: break
            }
        default: break
        }
        json(c, ["error": "unknown"], "404 Not Found")
    }
    // The browser extension's own small door. Websites cannot use it: they cannot fake an extension's origin, and they do not have its key.
    private func visitor(_ c: NWConnection, _ method: String, _ path: String, _ h: [String: String], _ body: Data) {
        guard let o = h["origin"], o.range(of: "^(chrome|moz|safari-web)-extension://[A-Za-z0-9-]+$", options: .regularExpression) != nil, method == "POST", body.count < 4 << 20 else { return send(c, "403 Forbidden", "text/plain", Data()) }
        let b = (try? JSONSerialization.jsonObject(with: body)) as? [String: Any] ?? [:]
        if path == "/ext/pair" { return door.ask(b["name"] as? String ?? "", b["code"] as? String ?? "") { t in if let t { self.json(c, ["key": t]) } else { self.json(c, ["error": "Not allowed in Moontide."], "403 Forbidden") } } }
        guard door.knows(h["authorization"]) else { return json(c, ["error": "unpaired"], "401 Unauthorized") }
        switch path {
        case "/ext/hello": let f = (lib.data["folders"] as? [String: Any] ?? [:]).values.compactMap { $0 as? [String: Any] }.filter { $0["deleted"] as? Bool != true }.map { ["id": $0["id"] ?? "", "name": $0["name"] ?? "", "parent": $0["parent"] ?? NSNull(), "island": $0["island"] ?? "home"] }
            let kept = lib.data["islands"] as? [String: Any] ?? [:], isles = Set(firstIslands.map { $0.0 }).union(kept.keys).subtracting(["hollow"]).compactMap { i -> [String: Any]? in let d = kept[i] as? [String: Any] ?? [:]; return (d["deleted"] as? Bool == true && i != "home") || d["archived"] as? Bool == true ? nil : ["id": i, "name": d["name"] ?? firstIslands.first { $0.0 == i }?.1 ?? "Island", "order": d["order"] ?? firstIslands.firstIndex { $0.0 == i } ?? 99] }
            return json(c, ["islands": isles, "island": catcher.prefs["captureIsland"] ?? catcher.prefs["isle"] ?? "home", "folders": f, "paused": catcher.paused, "home": catcher.prefs["captureFolder"] ?? NSNull()])
        case "/ext/save": do { return json(c, try catcher.take(b, from: "browser")) } catch Runner.Trouble.say(let m) { return json(c, ["error": m, "paused": catcher.paused], "409 Conflict") } catch { return json(c, ["error": error.localizedDescription], "500 Internal Server Error") }
        case "/ext/known": return json(c, ["urls": catcher.known(((b["urls"] as? [String]) ?? []).prefix(200).map { $0 })])
        case "/ext/show": NotificationCenter.default.post(name: .init("moontide.show"), object: b["id"] as? String ?? ""); return json(c, ["ok": true])
        default: return json(c, ["error": "unknown"], "404 Not Found")
        }
    }
    // Pictures load as plain images, so they are guarded by their unguessable names and by being same-origin only.
    private func picture(_ c: NWConnection, _ path: String, _ h: [String: String]) {
        let p = path.split(separator: "/").map(String.init), little = p.count == 3 && p[1] == "small"; guard h["sec-fetch-site"].map({ $0 == "same-origin" || $0 == "none" }) ?? true, let id = p.last, let f = little ? media.small(id) : media.file(id), let d = try? Data(contentsOf: f, options: .mappedIfSafe) else { return send(c, "404 Not Found", "text/plain", Data()) }
        let type = little ? "image/jpeg" : Media.sniff(d) ?? "application/octet-stream", keep = "Cache-Control: private, max-age=31536000, immutable\r\nAccept-Ranges: bytes\r\nContent-Security-Policy: sandbox\r\n"
        if let r = h["range"], r.hasPrefix("bytes=") { let q = r.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false), a = Int(q[0]) ?? 0, z = min(q.count > 1 ? Int(q[1]) ?? d.count - 1 : d.count - 1, d.count - 1); if a <= z, a >= 0 { return send(c, "206 Partial Content", type, d.subdata(in: a..<(z + 1)), false, keep + "Content-Range: bytes \(a)-\(z)/\(d.count)\r\n") } }
        send(c, "200 OK", type, d, false, keep)
    }
    private func answer(_ c: NWConnection, _ req: [String], _ h: [String: String], _ body: Data) {
        guard req.count >= 2 else { return c.cancel() }
        // Only pages served from here may talk to the library, whatever name a website tricks the browser into using.
        let hosts = ["localhost:\(port)", "127.0.0.1:\(port)"]
        if req[1].hasPrefix("/ext/"), let host = h["host"], hosts.contains(host) { return visitor(c, req[0], req[1], h, body) }
        guard let host = h["host"], hosts.contains(host), h["origin"].map({ o in hosts.contains { "http://\($0)" == o } }) ?? true else { return send(c, "403 Forbidden", "text/plain", Data("Not from here".utf8)) }
        let method = req[0], path = String(req[1].split(separator: "?", omittingEmptySubsequences: false)[0]).removingPercentEncoding ?? "/"
        if path.hasPrefix("/api/") {
            guard h["x-moontide"] == "1" else { return send(c, "403 Forbidden", "text/plain", Data()) }
            if method == "POST", path == "/api/media" { return json(c, media.add(body) ?? ["error": "Moontide cannot keep that kind of file."]) }
            if method == "POST", path == "/api/keep" { let name = (h["x-name"] ?? "").removingPercentEncoding ?? "file"; guard body.count < 60 << 20 else { return json(c, ["error": "That file is larger than 60 MB."]) }; return json(c, shelf.keep(body, name) ?? ["error": "That file could not be kept."]) }
            if method == "POST", path == "/api/document" { return json(c, documentText(body, (h["x-name"] ?? "").removingPercentEncoding ?? "").map { ["text": String($0.prefix(400_000))] } ?? ["error": "Moontide cannot read that kind of document."]) }
            switch (method, path) {
            case ("GET", "/api/rev"): return json(c, ["rev": lib.rev])
            case ("GET", "/api/library"): return json(c, ["rev": lib.rev, "data": lib.data])
            case ("PUT", "/api/library"):
                guard Int(h["if-match"] ?? "") == lib.rev else { return json(c, ["rev": lib.rev], "409 Conflict") }
                guard var d = Library.valid(try? JSONSerialization.jsonObject(with: body)) else { return json(c, ["error": "bad library"], "400 Bad Request") }
                for k in ["packs", "models", "people", "bits", "prefs", "islands"] where d[k] == nil { d[k] = lib.data[k] } // an older page must not drop what it does not know
                do { try lib.write(d); json(c, ["rev": lib.rev]); return catcher.fetch() } catch { return json(c, ["error": error.localizedDescription], "500 Internal Server Error") }
            default: return agents(c, method, path, body)
            }
        }
        if method == "GET", path.hasPrefix("/media/") { return picture(c, path, h) }
        guard method == "GET" || method == "HEAD" else { return send(c, "405 Method Not Allowed", "text/plain", Data()) }
        let root = web.standardizedFileURL.path, f = web.appendingPathComponent(path == "/" ? "index.html" : path).standardizedFileURL
        guard f.path.hasPrefix(root + "/"), let d = try? Data(contentsOf: f) else { return send(c, "404 Not Found", "text/plain", Data("Not found".utf8)) }
        let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "png": "image/png", "ttf": "font/ttf", "webmanifest": "application/manifest+json"]
        send(c, "200 OK", types[f.pathExtension] ?? "application/octet-stream", d, method == "HEAD")
    }
}

final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate, NSWindowDelegate, NSMenuDelegate {
    let lib = Library(); lazy var runner = Runner(lib.dir); lazy var server = Server(lib, Bundle.main.resourceURL!.appendingPathComponent("web"), runner)
    lazy var summon = Summon({ [unowned self] in config() }, { [unowned self] in home.appendingPathComponent("summon.html") }); let hot = HotKey(); var later: (() -> Void)?, typist: Typist?
    var window: NSWindow?, web: WKWebView?, status: NSStatusItem?, up = false, browserFirst = false
    var home: URL { URL(string: "http://localhost:\(server.port)/")! }

    func applicationDidFinishLaunching(_ n: Notification) {
        buildMenu()
        let s = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength); s.button?.image = NSImage(systemSymbolName: "moon.stars.fill", accessibilityDescription: "Moontide"); let m = NSMenu(); m.delegate = self; s.menu = m; status = s
        HotKey.fire = { [weak self] in self?.summon.toggle() }
        if env["MOONTIDE_DATA"] == nil || env["MOONTIDE_HOTKEY"] != nil { let want = UserDefaults.standard.object(forKey: "shortcut") as? Int ?? 0; if !hot.use(min(max(want, 0), HotKey.choices.count - 1)), want == 0 { hot.use(1) } }
        typist = Typist(lib, summon, server.catcher); server.typist = typist; typist?.sync()
        NotificationCenter.default.addObserver(forName: .init("moontide.show"), object: nil, queue: .main) { [weak self] n in self?.openPrompt(n.object as? String ?? "") }
        runner.changed = { [weak self] in guard let self else { return }; let n = runner.runs.filter { !$0.seen && $0.status != "running" }.count; status?.button?.title = n > 0 ? " \(n)" : ""; status?.length = NSStatusItem.variableLength }
        NSApp.servicesProvider = self; NSUpdateDynamicServices()
        server.ready = { [weak self] in guard let self else { return }; up = true; if let later { later(); self.later = nil } else if browserFirst { NSWorkspace.shared.open(home) } else { showWindow() } }
        server.failed = { let a = NSAlert(); a.messageText = "Moontide could not start"; a.informativeText = "Ports \(basePort) to \(basePort + 9) on this Mac are all in use. Quit another app that uses them and open Moontide again."; a.runModal(); NSApp.terminate(nil) }
        server.start()
    }
    func applicationWillTerminate(_ n: Notification) { runner.quit() }
    // The menu bar moon: pinned prompts first, then the few things worth reaching for.
    func menuNeedsUpdate(_ m: NSMenu) {
        m.removeAllItems(); func add(_ t: String, _ a: Selector?, _ to: NSMenu, _ o: Any? = nil) { let i = to.addItem(withTitle: t, action: a, keyEquivalent: ""); i.target = self; i.representedObject = o }
        let pins = (lib.data["prompts"] as? [String: Any] ?? [:]).values.compactMap { $0 as? [String: Any] }.filter { $0["pin"] as? Bool == true && $0["trashed"] as? Bool != true && $0["deleted"] as? Bool != true }.sorted { ($0["title"] as? String ?? "") < ($1["title"] as? String ?? "") }
        for p in pins.prefix(9) { let t = p["title"] as? String ?? ""; add("✦  " + String((t.isEmpty ? p["body"] as? String ?? "Untitled" : t).prefix(44)), #selector(pinned(_:)), m, p["id"]) }
        if !pins.isEmpty { m.addItem(.separator()) }
        add("Find a Prompt", #selector(summonNow), m); if hot.current < HotKey.choices.count - 1 { m.items.last?.title = "Find a Prompt   \(HotKey.choices[hot.current].name)" }
        add("Open Moontide", #selector(showWindow), m); add("Open in Browser", #selector(openBrowser), m); m.addItem(.separator())
        let sub = NSMenu(); for (i, c) in HotKey.choices.enumerated() { add(c.name, #selector(pickKey(_:)), sub, i); sub.items.last?.state = i == hot.current ? .on : .off }; m.addItem(withTitle: "Shortcut", action: nil, keyEquivalent: "").submenu = sub
        if !AXIsProcessTrusted() { add("Let Moontide Paste Into Gemini…", #selector(askPaste), m) }
        add("Show Library in Finder", #selector(reveal), m); m.addItem(.separator()); m.addItem(withTitle: "Quit Moontide", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "")
    }
    @objc func summonNow() { summon.show([:]) }
    @objc func pinned(_ i: NSMenuItem) { // plain prompts copy at once; ones with blanks open to be filled
        guard let id = i.representedObject as? String, let p = (lib.data["prompts"] as? [String: Any])?[id] as? [String: Any], let b = p["body"] as? String else { return }
        if b.range(of: "\\{\\{[^{}\n]+\\}\\}", options: .regularExpression) != nil { summon.show(["id": id]) } else { Handoff.copy(b) }
    }
    @objc func pickKey(_ i: NSMenuItem) { guard let n = i.representedObject as? Int else { return }; let was = hot.current; if hot.use(n) { UserDefaults.standard.set(n, forKey: "shortcut") } else { hot.use(was); let a = NSAlert(); a.messageText = "Another app is using that shortcut"; a.informativeText = "Pick a different one from the moon menu."; a.runModal() } }
    @objc func askPaste() { _ = AXIsProcessTrustedWithOptions([kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary) }
    // Right-click selected text in any app, then Services.
    @objc func saveSelection(_ b: NSPasteboard, userData: String?, error: AutoreleasingUnsafeMutablePointer<NSString>) {
        guard let t = b.string(forType: .string)?.trimmingCharacters(in: .whitespacesAndNewlines), !t.isEmpty else { return }
        typist?.send(t, NSWorkspace.shared.frontmostApplication?.localizedName ?? "")
    }
    @objc func useSelection(_ b: NSPasteboard, userData: String?, error: AutoreleasingUnsafeMutablePointer<NSString>) {
        guard let t = b.string(forType: .string), !t.isEmpty else { return }; if up { summon.show(["text": t]) } else { later = { [weak self] in self?.summon.show(["text": t]) } }
    }
    func config() -> WKWebViewConfiguration { let c = WKWebViewConfiguration(); c.mediaTypesRequiringUserActionForPlayback = []; c.userContentController.add(self, name: "moontide"); c.preferences.isElementFullscreenEnabled = false; return c }
    func openPrompt(_ id: String) { let fresh = window == nil; present(at: "#p=" + id); if !fresh, let d = try? JSONSerialization.data(withJSONObject: [id]) { web?.evaluateJavaScript("MT.openPrompt(\(String(decoding: d, as: UTF8.self))[0])") } }
    // moontide://browser opens the web version without a window.
    // moontide://prompt/<id> opens a prompt. moontide://save?url=…&text=… only shows a review; nothing is kept until the person says so.
    func application(_ a: NSApplication, open urls: [URL]) {
        guard let u = urls.first else { return }; guard up else { if u.host == "browser" { browserFirst = true } else { later = { [weak self] in self?.application(a, open: urls) } }; return }
        let last = u.lastPathComponent, q = URLComponents(url: u, resolvingAgainstBaseURL: false)?.queryItems ?? []
        if u.host == "browser" { openBrowser() } else if u.host == "prompt", last.range(of: "^[A-Za-z0-9-]{4,64}$", options: .regularExpression) != nil { openPrompt(last) }
        else if u.host == "save" { arrive(["url": q.first { $0.name == "url" }?.value ?? "", "text": String((q.first { $0.name == "text" }?.value ?? "").prefix(200_000))]) } else { showWindow() }
    }
    func arrive(_ o: [String: String]) { guard let d = try? JSONSerialization.data(withJSONObject: o) else { return }; let j = String(decoding: d, as: UTF8.self), fresh = window == nil; showWindow(); DispatchQueue.main.asyncAfter(deadline: .now() + (fresh ? 1.6 : 0)) { self.web?.evaluateJavaScript("MT.arrive(\(j))") } }
    func applicationShouldHandleReopen(_ a: NSApplication, hasVisibleWindows v: Bool) -> Bool { if !v { showWindow() }; return true }
    func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { false } // the browser version may still be open

    @objc func showWindow() { present(at: "") }
    func present(at hash: String) {
        guard up else { browserFirst = false; return }
        if let window { window.makeKeyAndOrderFront(nil); NSApp.activate(); return }
        let v = WKWebView(frame: .zero, configuration: config()); v.navigationDelegate = self; v.uiDelegate = self; v.underPageBackgroundColor = NSColor(red: 0.043, green: 0.051, blue: 0.188, alpha: 1); if env["MOONTIDE_INSPECT"] != nil { v.isInspectable = true }
        let w = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 820), styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
        w.title = "Moontide"; w.titleVisibility = .hidden; w.titlebarAppearsTransparent = true; w.backgroundColor = v.underPageBackgroundColor; w.minSize = NSSize(width: 760, height: 520); w.appearance = NSAppearance(named: .darkAqua); w.isReleasedWhenClosed = false; w.contentView = v; w.delegate = self
        w.center(); w.setFrameAutosaveName("Moontide"); window = w; web = v; v.load(URLRequest(url: hash.isEmpty ? home : URL(string: home.absoluteString + hash) ?? home)); w.makeKeyAndOrderFront(nil); w.makeFirstResponder(v); NSApp.activate()
    }
    func windowWillClose(_ n: Notification) { // let the page store its last words, then free it so the waves stop
        guard let v = web else { return }; window = nil; web = nil
        v.configuration.userContentController.removeScriptMessageHandler(forName: "moontide"); v.evaluateJavaScript("document.getElementById('editor').save?.(); MT.store._flush?.()") { _, _ in DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { v.loadHTMLString("", baseURL: nil) } }
    }
    @objc func openBrowser() { NSWorkspace.shared.open(home) }
    @objc func reveal() { if FileManager.default.fileExists(atPath: lib.file.path) { NSWorkspace.shared.activateFileViewerSelecting([lib.file]) } else { NSWorkspace.shared.open(lib.dir) } }
    @objc func page(_ i: NSMenuItem) { showWindow(); web?.evaluateJavaScript("MT.menu('\(i.representedObject as! String)')") }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard m.frameInfo.isMainFrame, let b = m.body as? [String: Any], let what = b["do"] as? String else { return }
        switch what {
        case "copy": if let t = b["text"] as? String { NSPasteboard.general.clearContents(); NSPasteboard.general.setString(t, forType: .string) }
        case "browser": openBrowser()
        case "link": if let t = b["url"] as? String, let u = URL(string: t), ["http", "https"].contains(u.scheme ?? "") { NSWorkspace.shared.open(u) }
        case "insert": if let t = b["text"] as? String { summon.hide(); DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) { self.typist?.insert(t) } }
        case "card": guard let t = b["png"] as? String, let d = Data(base64Encoded: t), let w = window else { return }; let p = NSSavePanel(); p.nameFieldStringValue = b["name"] as? String ?? "postcard.png"; p.allowedContentTypes = [.png]; p.beginSheetModal(for: w) { r in guard r == .OK, let u = p.url else { return }; do { try d.write(to: u, options: .atomic) } catch { NSAlert(error: error).runModal() } }
        case "hide": summon.hide()
        case "size": if m.webView === summon.web, let h = b["h"] as? Double { summon.place(height: h) }
        case "open": summon.hide(); if let id = b["id"] as? String { openPrompt(id) } else { showWindow() }
        case "drag": if let e = NSApp.currentEvent { window?.performDrag(with: e) }
        case "zoom": window?.performZoom(nil)
        case "export": guard let t = b["text"] as? String, let w = window else { return }; let p = NSSavePanel(); p.nameFieldStringValue = b["name"] as? String ?? "moontide.json"; p.allowedContentTypes = p.nameFieldStringValue.hasSuffix(".md") ? [.init(filenameExtension: "md") ?? .plainText] : [.json]
            p.beginSheetModal(for: w) { r in guard r == .OK, let u = p.url else { return }; do { try Data(t.utf8).write(to: u, options: .atomic) } catch { NSAlert(error: error).runModal() } }
        default: break
        }
    }
    func webView(_ v: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping @MainActor @Sendable ([URL]?) -> Void) { let o = NSOpenPanel(); o.allowsMultipleSelection = p.allowsMultipleSelection; o.begin { done($0 == .OK ? o.urls : nil) } }
    func webView(_ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures w: WKWindowFeatures) -> WKWebView? { nil } // no popups, ever
    func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping @MainActor @Sendable (WKNavigationActionPolicy) -> Void) {
        guard a.targetFrame?.isMainFrame == true, let u = a.request.url else { return d(a.targetFrame == nil ? .cancel : .allow) }
        d(u.scheme == "about" || (u.host == "localhost" && u.port == Int(server.port)) ? .allow : .cancel)
    }
    func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.reload() }

    func buildMenu() {
        let bar = NSMenu(); func menu(_ t: String, _ items: [NSMenuItem]) { let i = NSMenuItem(), m = NSMenu(title: t); items.forEach(m.addItem); i.submenu = m; bar.addItem(i); if t == "Window" { NSApp.windowsMenu = m } }
        func it(_ t: String, _ a: Selector?, _ k: String = "", _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem { let i = NSMenuItem(title: t, action: a, keyEquivalent: k); i.keyEquivalentModifierMask = mods; return i }
        func js(_ t: String, _ w: String, _ k: String = "", _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem { let i = it(t, #selector(page(_:)), k, mods); i.target = self; i.representedObject = w; return i }
        func me(_ t: String, _ a: Selector, _ k: String = "", _ mods: NSEvent.ModifierFlags = .command) -> NSMenuItem { let i = it(t, a, k, mods); i.target = self; return i }
        menu("Moontide", [it("About Moontide", #selector(NSApplication.orderFrontStandardAboutPanel(_:))), .separator(), it("Hide Moontide", #selector(NSApplication.hide(_:)), "h"), .separator(), it("Quit Moontide", #selector(NSApplication.terminate(_:)), "q")])
        menu("File", [js("New Prompt", "new", "n"), me("Open in Browser", #selector(openBrowser), "b", [.command, .shift]), .separator(), js("Import…", "import", "o"), js("Export Everything…", "export", "e", [.command, .shift]), me("Show Library in Finder", #selector(reveal)), .separator(), it("Close Window", #selector(NSWindow.performClose(_:)), "w")])
        menu("Edit", [it("Undo", Selector(("undo:")), "z"), it("Redo", Selector(("redo:")), "z", [.command, .shift]), .separator(), it("Cut", #selector(NSText.cut(_:)), "x"), it("Copy", #selector(NSText.copy(_:)), "c"), it("Paste", #selector(NSText.paste(_:)), "v"), it("Select All", #selector(NSText.selectAll(_:)), "a"), .separator(), js("Find", "find", "f"), me("Find From Anywhere", #selector(summonNow))])
        menu("View", [js("Just the Sea", "gaze", "g", [.command, .shift]), it("Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])])
        menu("Window", [me("Moontide", #selector(showWindow), "0"), it("Minimize", #selector(NSWindow.performMiniaturize(_:)), "m")]); NSApp.mainMenu = bar
    }
}
let app = NSApplication.shared, delegate = App()
app.setActivationPolicy(.regular); app.delegate = delegate; app.run()
