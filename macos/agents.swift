// Running prompts and handing them to other apps.
// Runs use the command-line tools the person already signed in to. They answer in text only, from an empty folder.
import AppKit
import NaturalLanguage

struct Step { var title: String, agent: String, label: String, promptId: String, text: String, ask: Bool, pics: [String], island: String
    init(_ d: [String: Any]) { title = d["title"] as? String ?? "Untitled"; agent = d["agent"] as? String ?? ""; label = d["label"] as? String ?? agent; promptId = d["promptId"] as? String ?? ""; text = d["text"] as? String ?? ""; ask = d["ask"] as? Bool ?? true; pics = (d["pics"] as? [String] ?? []).prefix(8).map { $0 }; island = String((d["island"] as? String ?? "").prefix(40)) }
    var json: [String: Any] { ["title": title, "agent": agent, "label": label, "promptId": promptId, "text": text, "ask": ask, "pics": pics, "island": island] }
}

final class Run {
    let id: String, hidden: Bool, started: Double
    var step: Step, thread: [[String: String]], next: [Step], status = "running", error = "", out = "", seen = false, ended = 0.0, use: [String: Double] = [:]
    fileprivate var process: Process?, buffer = Data(), complaint = Data(), stopped = false
    init(step: Step, thread: [[String: String]], next: [Step], hidden: Bool) {
        id = "r" + UUID().uuidString.lowercased().replacingOccurrences(of: "-", with: "").prefix(16); started = Date().timeIntervalSince1970 * 1000
        self.step = step; self.thread = thread; self.next = next; self.hidden = hidden
    }
    init?(_ d: [String: Any]) {
        guard let i = d["id"] as? String, let s = d["step"] as? [String: Any] else { return nil }
        id = i; hidden = false; started = d["started"] as? Double ?? 0; ended = d["ended"] as? Double ?? 0; step = Step(s); thread = d["thread"] as? [[String: String]] ?? []; next = (d["next"] as? [[String: Any]] ?? []).map(Step.init)
        status = d["status"] as? String ?? "done"; error = d["error"] as? String ?? ""; use = d["use"] as? [String: Double] ?? [:]; seen = d["seen"] as? Bool ?? true
        if status == "running" { status = "failed"; error = "Moontide was closed before this finished." }
    }
    func json(full: Bool) -> [String: Any] {
        var d: [String: Any] = ["id": id, "title": step.title, "agent": step.agent, "label": step.label, "promptId": step.promptId, "island": step.island, "status": status, "error": error, "started": started, "ended": ended, "seen": seen, "private": hidden, "waitingFor": next.first?.title ?? "", "use": use]
        if full { d["thread"] = thread; d["out"] = out; d["step"] = step.json; d["next"] = next.map(\.json) }
        return d
    }
}

final class Runner {
    private(set) var runs: [Run] = [], rev = 0
    private(set) var ready: [String: Bool] = [:], models: [[String: String]] = []
    private var lookedUp = Date.distantPast
    let dir: URL, desk: URL, home = FileManager.default.homeDirectoryForCurrentUser.path
    var changed: (() -> Void)?, picture: ((String) -> URL?)?

    init(_ base: URL) {
        dir = base.appendingPathComponent("runs"); desk = base.appendingPathComponent("desk")
        for d in [dir, desk] { try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true) }
        let files = ((try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil)) ?? []).filter { $0.pathExtension == "json" }
        runs = files.compactMap { u in (try? Data(contentsOf: u)).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }.flatMap(Run.init) }.sorted { $0.started > $1.started }
    }
    private func tool(_ n: String) -> String? {
        ["\(home)/.local/bin", "/opt/homebrew/bin", "/usr/local/bin", "\(home)/bin", "\(home)/.npm-global/bin", "\(home)/.bun/bin"].map { "\($0)/\(n)" }.first { FileManager.default.isExecutableFile(atPath: $0) }
    }
    private var childEnv: [String: String] {
        var e = ["HOME": home, "USER": NSUserName(), "LOGNAME": NSUserName(), "LANG": "en_US.UTF-8", "PATH": "\(home)/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin", "TMPDIR": NSTemporaryDirectory(), "NO_COLOR": "1"]
        for k in ["SSL_CERT_FILE", "HTTPS_PROXY", "HTTP_PROXY", "NO_PROXY"] { if let v = env[k] { e[k] = v } }; return e
    }
    // Which agents can run here, and any models their tools know that the page does not.
    func look(_ done: @escaping () -> Void) {
        guard Date().timeIntervalSince(lookedUp) > 45 else { return done() }
        lookedUp = Date(); ready = ["claude": tool("claude") != nil, "openai": tool("codex") != nil, "gemini": tool("agy") != nil, "local": false]; models = []
        if let raw = try? Data(contentsOf: URL(fileURLWithPath: "\(home)/.codex/models_cache.json")), let d = try? JSONSerialization.jsonObject(with: raw) as? [String: Any] {
            for m in d["models"] as? [[String: Any]] ?? [] where m["visibility"] as? String == "list" { if let s = m["slug"] as? String { models.append(["provider": "openai", "id": s, "name": (m["display_name"] as? String ?? s).replacingOccurrences(of: "GPT-", with: "").replacingOccurrences(of: "-", with: " ")]) } }
        }
        var ask = URLRequest(url: URL(string: "http://127.0.0.1:11434/api/tags")!); ask.timeoutInterval = 1.2
        URLSession.shared.dataTask(with: ask) { d, _, _ in
            let list = d.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }?["models"] as? [[String: Any]] ?? []
            DispatchQueue.main.async { for m in list { if let n = m["name"] as? String { self.models.append(["provider": "local", "id": n, "name": n.replacingOccurrences(of: ":latest", with: "")]) } }; self.ready["local"] = !list.isEmpty && self.tool("ollama") != nil; done() }
        }.resume()
    }

    func find(_ id: String) -> Run? { runs.first { $0.id == id } }
    var busy: Int { runs.filter { $0.status == "running" }.count }
    private func bump() { rev += 1; changed?() }
    private func save(_ r: Run) {
        guard !r.hidden else { return }
        try? JSONSerialization.data(withJSONObject: r.json(full: true), options: [.sortedKeys]).write(to: dir.appendingPathComponent("\(r.id).json"), options: .atomic)
        for old in runs.filter({ !$0.hidden && $0.status != "running" }).dropFirst(200) { remove(old) }
    }
    func remove(_ r: Run) { r.stopped = true; r.process?.terminate(); runs.removeAll { $0 === r }; if !r.hidden { try? FileManager.default.removeItem(at: dir.appendingPathComponent("\(r.id).json")) }; bump() }
    func stop(_ r: Run) { r.stopped = true; r.process?.terminate(); if r.status == "waiting" { r.status = "done"; r.next = []; save(r); bump() } }
    func see(_ r: Run) { guard !r.seen, r.status != "running" else { return }; r.seen = true; save(r); bump() }
    func quit() { for r in runs where r.status == "running" { r.stopped = true; r.process?.terminate(); r.status = "failed"; r.error = "Moontide was closed before this finished."; save(r) } }

    // The whole conversation goes along each time, so any agent can pick up where another left off.
    private func words(_ r: Run) -> String {
        if r.thread.count < 2 { return r.thread.last?["text"] ?? "" }
        return "This is a conversation in progress. Reply only to the last message.\n\n" + r.thread.map { "<\($0["role"] == "you" ? "user" : "assistant")>\n\($0["text"] ?? "")\n</\($0["role"] == "you" ? "user" : "assistant")>" }.joined(separator: "\n\n")
    }
    enum Trouble: Error { case say(String) }
    @discardableResult func start(_ step: Step, thread: [[String: String]] = [], next: [Step] = [], hidden: Bool) throws -> Run {
        guard busy < 4 else { throw Trouble.say("Four agents are already at sea. Let one come back first.") }
        let r = Run(step: step, thread: thread + [["role": "you", "text": step.text]], next: next, hidden: hidden)
        let parts = step.agent.split(separator: ":", maxSplits: 1).map(String.init), model = parts.count > 1 && parts[1] != "any" ? parts[1] : nil
        guard let who = parts.first, model?.range(of: "^[A-Za-z0-9][A-Za-z0-9._:/-]*$", options: .regularExpression) != nil || model == nil else { throw Trouble.say("That model name has characters that cannot be used.") }
        let text = words(r), p = Process(); var input: String? = text, args: [String], bin: String?
        switch who {
        case "claude": bin = tool("claude"); args = ["-p", "--safe-mode", "--tools", "", "--no-session-persistence", "--system-prompt", "You are a helpful assistant. Answer the person directly. You have no tools or files in this conversation.", "--output-format", "stream-json", "--verbose", "--include-partial-messages"] + (model.map { ["--model", $0] } ?? [])
        case "openai": bin = tool("codex"); args = ["exec", "--json", "--ephemeral", "--skip-git-repo-check", "--ignore-user-config", "--ignore-rules", "-s", "read-only"] + (model.map { ["-m", $0] } ?? []) + ["-"]
        case "gemini": bin = tool("agy"); args = ["--sandbox"] + (model.map { ["--model", $0] } ?? []) + ["-p=Answer in text only, without tools or files.\n\n" + text]; input = nil
        case "local": bin = tool("ollama"); guard let model else { throw Trouble.say("Pick one of the models on this Mac first.") }; args = ["run", model]
        default: throw Trouble.say("This agent can only be opened, not run from here.")
        }
        let shots = step.pics.compactMap { picture?($0) }
        if !shots.isEmpty, who == "openai" { args.insert(contentsOf: shots.map { "--image=\($0.path)" }, at: args.count - 1) }
        if !shots.isEmpty, who == "claude" { // pictures travel inside the message
            let blocks: [[String: Any]] = shots.compactMap { u in guard let d = try? Data(contentsOf: u), let t = Media.sniff(d), ["image/png", "image/jpeg", "image/gif", "image/webp"].contains(t), d.count < 5 << 20 else { return nil }; return ["type": "image", "source": ["type": "base64", "media_type": t, "data": d.base64EncodedString()]] }
            if let j = try? JSONSerialization.data(withJSONObject: ["type": "user", "message": ["role": "user", "content": blocks + [["type": "text", "text": text]]]]) { input = String(decoding: j, as: UTF8.self) + "\n"; args += ["--input-format", "stream-json"] }
        }
        guard let bin else { throw Trouble.say("The tool that runs \(step.label) is not installed on this Mac.") }
        guard args.joined().utf8.count < 900_000 else { throw Trouble.say("This prompt is too long to run here. Use Paste.") }
        p.executableURL = URL(fileURLWithPath: bin); p.arguments = args; p.environment = childEnv; p.currentDirectoryURL = desk
        let o = Pipe(), e = Pipe(), i = Pipe(); p.standardOutput = o; p.standardError = e; p.standardInput = input == nil ? FileHandle.nullDevice : i
        let group = DispatchGroup(); group.enter(); group.enter(); group.enter()
        o.fileHandleForReading.readabilityHandler = { h in let d = h.availableData; DispatchQueue.main.async { if d.isEmpty { group.leave() } else { self.take(r, who, d) } }; if d.isEmpty { h.readabilityHandler = nil } }
        e.fileHandleForReading.readabilityHandler = { h in let d = h.availableData; DispatchQueue.main.async { if d.isEmpty { group.leave() } else if r.complaint.count < 60000 { r.complaint.append(d) } }; if d.isEmpty { h.readabilityHandler = nil } }
        p.terminationHandler = { _ in DispatchQueue.main.async { group.leave() } }
        do { try p.run() } catch { throw Trouble.say("\(step.label) could not start: \(error.localizedDescription)") }
        if let input { DispatchQueue.global().async { signal(SIGPIPE, SIG_IGN); try? i.fileHandleForWriting.write(contentsOf: Data(input.utf8)); try? i.fileHandleForWriting.close() } }
        r.process = p; runs.insert(r, at: 0); save(r); bump()
        DispatchQueue.main.asyncAfter(deadline: .now() + 1200) { [weak r] in if let r, r.status == "running" { r.error = "This took longer than 20 minutes, so it was stopped."; p.terminate() } }
        group.notify(queue: .main) { self.finish(r, who, Int(p.terminationStatus)) }
        return r
    }
    private func take(_ r: Run, _ who: String, _ d: Data) {
        r.buffer.append(d)
        if who == "gemini" || who == "local" { if let s = String(data: r.buffer, encoding: .utf8) { r.out += s; r.buffer = Data() }; return }
        while let nl = r.buffer.firstIndex(of: 10) {
            let line = r.buffer[r.buffer.startIndex..<nl]; r.buffer = Data(r.buffer[r.buffer.index(after: nl)...])
            guard let o = try? JSONSerialization.jsonObject(with: line) as? [String: Any], let type = o["type"] as? String else { continue }
            if who == "claude" {
                if type == "stream_event", let ev = o["event"] as? [String: Any], let delta = ev["delta"] as? [String: Any], let t = delta["text"] as? String { r.out += t }
                if type == "result" { if let c = o["total_cost_usd"] as? Double { r.use["cost"] = c }; if let u = o["usage"] as? [String: Any] { r.use["in"] = ["input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"].reduce(0) { $0 + (u[$1] as? Double ?? 0) }; r.use["out"] = u["output_tokens"] as? Double ?? 0 } }
                if type == "result", let t = o["result"] as? String { if o["is_error"] as? Bool == true { r.error = t } else if !t.isEmpty { r.out = t } }
            } else {
                if type == "item.completed", let it = o["item"] as? [String: Any], it["type"] as? String == "agent_message", let t = it["text"] as? String { r.out += (r.out.isEmpty ? "" : "\n\n") + t }
                if type == "turn.failed", let x = o["error"] as? [String: Any], let m = x["message"] as? String { r.error = m }
                if type == "error", let m = o["message"] as? String { r.error = m }
                if type == "turn.completed" { r.error = ""; if let u = o["usage"] as? [String: Any] { r.use["in"] = u["input_tokens"] as? Double ?? 0; r.use["out"] = u["output_tokens"] as? Double ?? 0 } }
            }
        }
    }
    private func finish(_ r: Run, _ who: String, _ code: Int) {
        guard r.status == "running", runs.contains(where: { $0 === r }) else { return }
        r.process = nil; r.ended = Date().timeIntervalSince1970 * 1000
        let ansi = "\u{1b}\\[[0-9;?]*[A-Za-z]"; r.out = r.out.replacingOccurrences(of: ansi, with: "", options: .regularExpression).trimmingCharacters(in: .whitespacesAndNewlines)
        if !r.out.isEmpty { r.thread.append(["role": "agent", "text": r.out, "label": r.step.label, "agent": r.step.agent]) }
        if r.stopped { r.status = "stopped"; r.seen = true } else if code != 0 || r.out.isEmpty || !r.error.isEmpty {
            r.status = "failed"; if r.error.isEmpty { r.error = String(decoding: r.complaint, as: UTF8.self).replacingOccurrences(of: ansi, with: "", options: .regularExpression).split(separator: "\n").suffix(3).joined(separator: "\n") }
            if r.error.isEmpty { r.error = "\(r.step.label) came back without an answer." }
        } else if let n = r.next.first, !n.ask { r.status = "done"; do { try advance(r); r.seen = true } catch { r.status = "waiting" } } else { r.status = r.next.isEmpty ? "done" : "waiting" }
        r.out = ""; save(r); bump()
    }
    // The next prompt in a chain gets the last answer, in place of {{previous}} or at its end.
    @discardableResult func advance(_ r: Run) throws -> Run {
        guard var n = r.next.first else { throw Trouble.say("There is no next step.") }
        let last = r.thread.last { $0["role"] == "agent" }?["text"] ?? "", mark = "\\{\\{\\s*(previous|output)\\s*\\}\\}"
        n.text = n.text.range(of: mark, options: .regularExpression) != nil ? n.text.replacingOccurrences(of: mark, with: NSRegularExpression.escapedTemplate(for: last), options: .regularExpression) : n.text + "\n\nFrom the step before (\(r.step.title)):\n\n" + last
        let made = try start(n, next: Array(r.next.dropFirst()), hidden: r.hidden); r.next = []; if r.status == "waiting" { r.status = "done" }; r.seen = true; save(r); bump(); return made
    }
}

// Opens another app with the prompt waiting in its message box.
enum Handoff {
    static let web = ["openai": "https://chatgpt.com/", "claude": "https://claude.ai/new", "gemini": "https://gemini.google.com/app", "grok": "https://grok.com/", "perplexity": "https://www.perplexity.ai/", "mistral": "https://chat.mistral.ai/chat", "deepseek": "https://chat.deepseek.com/", "copilot": "https://copilot.microsoft.com/", "kimi": "https://www.kimi.com/", "qwen": "https://chat.qwen.ai/", "meta": "https://www.meta.ai/"]
    static let send = ["perplexity": "https://www.perplexity.ai/search?q=", "mistral": "https://chat.mistral.ai/chat?q="] // these start as soon as they open
    static func has(_ u: String) -> Bool { URL(string: u).flatMap { NSWorkspace.shared.urlForApplication(toOpen: $0) } != nil }
    static func copy(_ t: String) { NSPasteboard.general.clearContents(); NSPasteboard.general.setString(t, forType: .string) }
    static func open(_ agent: String, _ text: String, go: Bool) -> String {
        let who = String(agent.split(separator: ":").first ?? ""), code = text.addingPercentEncoding(withAllowedCharacters: CharacterSet(charactersIn: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.~")) ?? "", ws = NSWorkspace.shared
        if go, let s = send[who], code.count < 6000, let u = URL(string: s + code) { ws.open(u); return "sent" }
        if who == "claude", has("claude://claude.ai/new"), text.count < 13000, let u = URL(string: "claude://claude.ai/new?q=" + code) { ws.open(u); return "filled" }
        if who == "openai", !agent.hasSuffix(":dots"), has("codex://new"), code.count < 30000, let u = URL(string: "codex://new?prompt=" + code) { ws.open(u); return "filled" }
        copy(text)
        let app = agent == "openai:dots" ? "codex://dots" : who == "openai" ? "codex://launch" : who == "gemini" ? "googlegemini://newchat?ext_src=app_shortcut" : who == "claude" ? "claude://claude.ai/new" : ""
        if !app.isEmpty, has(app), let u = URL(string: app) { ws.open(u); if who == "gemini", AXIsProcessTrusted() { paste("com.google.GeminiMacOS", 12); return "pasted" }; return "copied" }
        if let w = web[who], let u = URL(string: w) { ws.open(u) }
        return "copied"
    }
    // Only when the person has allowed Moontide under Accessibility. Never presses Return.
    static func paste(_ bundle: String, _ tries: Int) {
        guard tries > 0 else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) {
            guard NSWorkspace.shared.frontmostApplication?.bundleIdentifier == bundle else { return paste(bundle, tries - 1) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { guard NSWorkspace.shared.frontmostApplication?.bundleIdentifier == bundle else { return }; for down in [true, false] { let e = CGEvent(keyboardEventSource: nil, virtualKey: 9, keyDown: down); e?.flags = .maskCommand; e?.post(tap: .cghidEventTap) } }
        }
    }
}

// Search by meaning, worked out on this Mac with Apple's sentence model.
final class Meaning {
    private let queue = DispatchQueue(label: "meaning"), model = NLEmbedding.sentenceEmbedding(for: .english)
    private var known: [String: (Double, [Double])] = [:]
    private func vector(_ s: String) -> [Double]? { guard let v = model?.vector(for: s.lowercased()) else { return nil }; let n = sqrt(v.reduce(0) { $0 + $1 * $1 }); return n > 0 ? v.map { $0 / n } : nil }
    func near(_ q: String, _ prompts: [String: Any], _ done: @escaping ([String]) -> Void) {
        queue.async {
            guard let a = self.vector(q) else { return DispatchQueue.main.async { done([]) } }
            var hits: [(String, Double)] = []
            for (id, any) in prompts { guard let p = any as? [String: Any], p["deleted"] as? Bool != true, p["trashed"] as? Bool != true else { continue }
                let m = (p["m"] as? NSNumber)?.doubleValue ?? 0
                if self.known[id]?.0 != m { let t = p["title"] as? String ?? "", b = p["body"] as? String ?? ""; self.known[id] = (m, self.vector(t + ". " + String(b.prefix(260))) ?? []) }
                if let v = self.known[id]?.1, v.count == a.count { hits.append((id, zip(a, v).reduce(0) { $0 + $1.0 * $1.1 })) } }
            let top = hits.sorted { $0.1 > $1.1 }.prefix(5).filter { $0.1 > 0.3 }.map(\.0); DispatchQueue.main.async { done(Array(top)) }
        }
    }
}
