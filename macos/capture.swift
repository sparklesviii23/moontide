// Things that arrive from outside: captures from the browser, pictures, documents, links.
// Everything captured is data. It is cleaned, measured and stored, never run.
import AppKit
import AVFoundation
import CryptoKit
import PDFKit
import Vision

let stampNow = { Date().timeIntervalSince1970 * 1000 }
func newId() -> String { UUID().uuidString.lowercased().replacingOccurrences(of: "-", with: "") }
func sha(_ d: Data) -> String { SHA256.hash(data: d).prefix(16).map { String(format: "%02x", $0) }.joined() }

// Pictures, clips and their small versions, kept as ordinary files next to the library.
final class Media {
    let dir: URL, thumbs: URL
    static let types = ["image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp", "image/heic": "heic", "image/avif": "avif", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm"]
    init(_ base: URL) { dir = base.appendingPathComponent("media"); thumbs = dir.appendingPathComponent("small"); try? FileManager.default.createDirectory(at: thumbs, withIntermediateDirectories: true) }
    static func sniff(_ d: Data) -> String? { // what the file is, not what it says it is
        let b = [UInt8](d.prefix(16)); guard b.count > 11 else { return nil }; let s = String(decoding: b[4..<12], as: UTF8.self)
        if b.starts(with: [0x89, 0x50, 0x4e, 0x47]) { return "image/png" }; if b.starts(with: [0xff, 0xd8, 0xff]) { return "image/jpeg" }; if b.starts(with: [0x47, 0x49, 0x46, 0x38]) { return "image/gif" }
        if b.starts(with: [0x52, 0x49, 0x46, 0x46]), String(decoding: b[8..<12], as: UTF8.self) == "WEBP" { return "image/webp" }; if b.starts(with: [0x1a, 0x45, 0xdf, 0xa3]) { return "video/webm" }
        if s.hasPrefix("ftyp") { return s.hasSuffix("qt  ") ? "video/quicktime" : s.contains("hei") || s.contains("mif") ? "image/heic" : s.contains("avif") ? "image/avif" : "video/mp4" }; return nil
    }
    func file(_ id: String) -> URL? { id.range(of: "^[a-f0-9]{32}\\.[a-z0-9]{3,4}$", options: .regularExpression) == nil ? nil : dir.appendingPathComponent(id) }
    func small(_ id: String) -> URL? { file(id).map { thumbs.appendingPathComponent($0.deletingPathExtension().lastPathComponent + ".jpg") } }
    func add(_ d: Data) -> [String: Any]? {
        guard d.count < 200 << 20, let type = Media.sniff(d), let ext = Media.types[type] else { return nil }
        let id = sha(d) + "." + ext, f = dir.appendingPathComponent(id); if !FileManager.default.fileExists(atPath: f.path) { do { try d.write(to: f, options: .atomic) } catch { return nil } }
        var out: [String: Any] = ["id": id, "type": type, "bytes": d.count]
        if type.hasPrefix("video") { let a = AVURLAsset(url: f), g = AVAssetImageGenerator(asset: a); g.appliesPreferredTrackTransform = true; g.maximumSize = CGSize(width: 520, height: 520); if let i = try? g.copyCGImage(at: CMTime(seconds: 0.4, preferredTimescale: 600), actualTime: nil) { out["w"] = i.width; out["h"] = i.height; if let j = NSBitmapImageRep(cgImage: i).representation(using: .jpeg, properties: [.compressionFactor: 0.82]) { try? j.write(to: small(id)!) } } }
        else { guard let s = CGImageSourceCreateWithData(d as CFData, nil), let p = CGImageSourceCopyPropertiesAtIndex(s, 0, nil) as? [CFString: Any], let w = p[kCGImagePropertyPixelWidth] as? Int, let h = p[kCGImagePropertyPixelHeight] as? Int, w > 0, h > 0, w * h < 120_000_000 else { try? FileManager.default.removeItem(at: f); return nil }
            out["w"] = w; out["h"] = h; if !FileManager.default.fileExists(atPath: small(id)!.path), let t = CGImageSourceCreateThumbnailAtIndex(s, 0, [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceThumbnailMaxPixelSize: 520, kCGImageSourceCreateThumbnailWithTransform: true] as CFDictionary) { let flat = CGContext(data: nil, width: t.width, height: t.height, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue); flat?.setFillColor(CGColor(red: 0.13, green: 0.14, blue: 0.37, alpha: 1)); flat?.fill(CGRect(x: 0, y: 0, width: t.width, height: t.height)); flat?.draw(t, in: CGRect(x: 0, y: 0, width: t.width, height: t.height)); if let i = flat?.makeImage(), let j = NSBitmapImageRep(cgImage: i).representation(using: .jpeg, properties: [.compressionFactor: 0.84]) { try? j.write(to: small(id)!) } } }
        return out
    }
    // Words inside a picture, read on this Mac.
    static func words(_ d: Data, _ done: @escaping (String) -> Void) {
        DispatchQueue.global().async { let r = VNRecognizeTextRequest(); r.recognitionLevel = .accurate; r.usesLanguageCorrection = true; r.automaticallyDetectsLanguage = true; try? VNImageRequestHandler(data: d).perform([r])
            var out = "", last: CGRect? = nil // lines close together belong to the same paragraph
            for o in r.results ?? [] { guard let t = o.topCandidates(1).first?.string else { continue }; let b = o.boundingBox; if let l = last { out += l.minY - b.maxY > b.height * 0.9 ? "\n\n" : "\n" }; out += t; last = b }
            DispatchQueue.main.async { done(out) } }
    }
    private var prints: [String: VNFeaturePrintObservation] = [:]; private let eye = DispatchQueue(label: "look")
    private func look(_ u: URL) -> VNFeaturePrintObservation? { let r = VNGenerateImageFeaturePrintRequest(); try? VNImageRequestHandler(url: u).perform([r]); return r.results?.first as? VNFeaturePrintObservation }
    func alike(_ id: String, _ all: [String], _ done: @escaping ([String]) -> Void) {
        eye.async { func p(_ i: String) -> VNFeaturePrintObservation? { if let k = self.prints[i] { return k }; guard let u = self.small(i), let k = self.look(u) else { return nil }; self.prints[i] = k; return k }
            guard let a = p(id) else { return DispatchQueue.main.async { done([]) } }
            var hits: [(String, Float)] = []; for i in Set(all) where i != id { var d: Float = 0; if let b = p(i), (try? a.computeDistance(&d, to: b)) != nil { hits.append((i, d)) } }
            let top = hits.sorted { $0.1 < $1.1 }.prefix(12).filter { $0.1 < 0.95 }.map(\.0); DispatchQueue.main.async { done(Array(top)) } }
    }
}

// Text out of ordinary documents.
func documentText(_ d: Data, _ name: String) -> String? {
    let ext = (name as NSString).pathExtension.lowercased()
    if ext == "pdf" || d.starts(with: Data("%PDF".utf8)) { return PDFDocument(data: d)?.string }
    let kinds: [String: NSAttributedString.DocumentType] = ["docx": .officeOpenXML, "doc": .docFormat, "rtf": .rtf, "odt": .openDocument]
    if let k = kinds[ext] { return (try? NSAttributedString(data: d, options: [.documentType: k], documentAttributes: nil))?.string }
    guard d.count < 8 << 20, let s = String(data: d, encoding: .utf8), !s.contains("\0") else { return nil }; return ext == "html" || ext == "htm" ? Page.plain(s) : s
}

// Files kept next to prompts as reference. Only files the person picked or dropped can ever be read.
final class Shelf {
    let dir: URL, list: URL; private var picked: Set<String> = []
    init(_ base: URL) { dir = base.appendingPathComponent("files"); list = base.appendingPathComponent("picked.json"); try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true); if let d = try? Data(contentsOf: list), let a = try? JSONSerialization.jsonObject(with: d) as? [String] { picked = Set(a) } }
    func url(_ f: [String: Any]) -> URL? { if let i = f["id"] as? String, i.range(of: "^[a-f0-9]{32}(\\.[a-z0-9]{1,8})?$", options: .regularExpression) != nil { return dir.appendingPathComponent(i) }; if let p = f["path"] as? String, picked.contains(p) { return URL(fileURLWithPath: p) }; return nil }
    private func facts(_ u: URL) -> [String: Any] { let a = try? FileManager.default.attributesOfItem(atPath: u.path); return ["size": a?[.size] as? Int ?? 0, "mtime": ((a?[.modificationDate] as? Date)?.timeIntervalSince1970 ?? 0) * 1000] }
    func keep(_ d: Data, _ name: String) -> [String: Any]? { let ext = (name as NSString).pathExtension.lowercased().filter { $0.isASCII && ($0.isLetter || $0.isNumber) }, id = sha(d) + (ext.isEmpty ? "" : "." + ext.prefix(8)), u = dir.appendingPathComponent(id); do { try d.write(to: u, options: .atomic) } catch { return nil }; return facts(u).merging(["id": id, "name": name]) { a, _ in a } }
    func pick(_ done: @escaping ([[String: Any]]) -> Void) { let o = NSOpenPanel(); o.allowsMultipleSelection = true; o.canChooseDirectories = false; o.message = "Choose files to send along with this prompt"; NSApp.activate(ignoringOtherApps: true)
        o.begin { r in guard r == .OK else { return done([]) }; for u in o.urls { self.picked.insert(u.path) }; if let d = try? JSONSerialization.data(withJSONObject: Array(self.picked)) { try? d.write(to: self.list, options: .atomic) }; done(o.urls.map { self.facts($0).merging(["path": $0.path, "name": $0.lastPathComponent]) { a, _ in a } }) } }
    func state(_ f: [String: Any]) -> String { guard let u = url(f), FileManager.default.fileExists(atPath: u.path) else { return "missing" }; let n = facts(u); return f["id"] == nil && (n["size"] as? Int != f["size"] as? Int || abs((n["mtime"] as? Double ?? 0) - (f["mtime"] as? Double ?? 0)) > 1500) ? "changed" : "ok" }
}

// Reading one public page the person asked for.
enum Page {
    static func decode(_ s: String) -> String { var o = s; for (a, b) in ["&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'", "&apos;": "'", "&nbsp;": " ", "&mdash;": "—", "&ndash;": "–", "&hellip;": "…", "&rsquo;": "’", "&lsquo;": "‘", "&ldquo;": "“", "&rdquo;": "”"] { o = o.replacingOccurrences(of: a, with: b) }
        if let r = try? NSRegularExpression(pattern: "&#(x?)([0-9a-fA-F]+);") { for m in r.matches(in: o, range: NSRange(o.startIndex..., in: o)).reversed() { let n = o as NSString; if let v = UInt32(n.substring(with: m.range(at: 2)), radix: m.range(at: 1).length > 0 ? 16 : 10), let u = Unicode.Scalar(v) { o = n.replacingCharacters(in: m.range, with: String(u)) } } }
        return o.replacingOccurrences(of: "&amp;", with: "&") }
    static func cut(_ s: String, _ p: String, _ w: String = "") -> String { s.replacingOccurrences(of: p, with: w, options: [.regularExpression, .caseInsensitive]) }
    static func plain(_ h: String) -> String { var s = cut(h, "<(script|style|noscript|svg|template|nav|footer|aside|form|button|header)\\b[\\s\\S]*?</\\1>"); s = cut(s, "<!--[\\s\\S]*?-->"); s = cut(s, "[ \\t\\r\\n]+", " "); s = cut(s, "<br\\s*/?>", "\n"); s = cut(s, "<li\\b[^>]*>", "\n- "); s = cut(s, "</(p|div|h[1-6]|section|article|blockquote|pre|tr|ul|ol)>", "\n\n"); s = decode(cut(s, "<[^>]+>")); s = cut(s, "[ \\t]*\\n[ \\t]*", "\n"); return cut(s, "\\n{3,}", "\n\n").trimmingCharacters(in: .whitespacesAndNewlines) }
    static func first(_ s: String, _ p: String) -> String? { guard let r = try? NSRegularExpression(pattern: p, options: [.caseInsensitive]), let m = r.firstMatch(in: s, range: NSRange(s.startIndex..., in: s)), m.numberOfRanges > 1, let q = Range(m.range(at: 1), in: s) else { return nil }; return decode(String(s[q])).trimmingCharacters(in: .whitespacesAndNewlines) }
    static func meta(_ h: String, _ k: String) -> String? { first(h, "<meta[^>]+(?:name|property|itemprop)=[\"']\(k)[\"'][^>]+content=\"([^\"]*)\"") ?? first(h, "<meta[^>]+(?:name|property|itemprop)=[\"']\(k)[\"'][^>]+content='([^']*)'") ?? first(h, "<meta[^>]+content=\"([^\"]*)\"[^>]+(?:name|property|itemprop)=[\"']\(k)[\"']") }
    static func safe(_ s: String?) -> URL? { // public https addresses only, never something on this network
        guard let s, s.count < 2000, let u = URL(string: s), u.scheme == "https", u.user == nil, u.port == nil || u.port == 443, let h = u.host?.lowercased(), h.contains("."), !h.hasSuffix(".local"), !h.hasSuffix(".localhost"), !h.hasSuffix(".internal"), h.range(of: "^[0-9.]+$|:", options: .regularExpression) == nil else { return nil }; return u
    }
    final class Guard: NSObject, URLSessionTaskDelegate { func urlSession(_ s: URLSession, task: URLSessionTask, willPerformHTTPRedirection r: HTTPURLResponse, newRequest q: URLRequest, completionHandler done: @escaping (URLRequest?) -> Void) { done(safe(q.url?.absoluteString) == nil ? nil : q) } }
    static let net: URLSession = { let c = URLSessionConfiguration.ephemeral; c.timeoutIntervalForRequest = 15; c.timeoutIntervalForResource = 60; c.httpCookieStorage = nil; return URLSession(configuration: c, delegate: Guard(), delegateQueue: nil) }()
    static func get(_ u: URL, _ limit: Int = 25 << 20, _ done: @escaping (Data?, String) -> Void) { var q = URLRequest(url: u); q.setValue("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15", forHTTPHeaderField: "User-Agent"); net.dataTask(with: q) { d, r, _ in let h = r as? HTTPURLResponse, ok = h.map { 200..<300 ~= $0.statusCode } ?? false; DispatchQueue.main.async { done(ok && (d?.count ?? 0) < limit ? d : nil, h.map { String($0.statusCode) } ?? "") } }.resume() }

    // Returns pieces for the review step: who, when, the text, any code blocks and pictures. Missing things stay missing.
    static func read(_ link: String, _ done: @escaping ([String: Any]) -> Void) {
        guard let u = safe(link.trimmingCharacters(in: .whitespacesAndNewlines)) else { return done(["error": "That is not a web address Moontide can open."]) }
        let host = cut(u.host!.lowercased(), "^(www|m|mobile|old)\\."), enc = u.absoluteString.addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? "", gone = ["error": "That page did not open. It may be private, or it may be gone."]
        func json(_ d: Data?) -> [String: Any]? { d.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } }
        if host == "x.com" || host == "twitter.com" {
            guard let id = first(u.path, "/status(?:es)?/(\\d{1,25})") else { return done(["error": "Paste the link of one post, not a profile."]) }
            return get(URL(string: "https://publish.x.com/oembed?omit_script=1&dnt=true&url=\(enc)")!) { d, _ in
                guard let o = json(d), let h = o["html"] as? String else { return done(gone) }; let handle = (o["author_url"] as? String).flatMap { URL(string: $0)?.lastPathComponent } ?? ""
                let body = first(h, "<p[^>]*>([\\s\\S]*?)</p>").map { cut(cut($0, "<br\\s*/?>", "\n"), "<[^>]+>") } ?? "", text = decode(cut(body, "\\s*(?:https://t\\.co/\\w+|pic\\.(?:twitter|x)\\.com/\\w+)\\s*$"))
                done(["site": "x", "url": "https://x.com/\(handle)/status/\(id)", "id": id, "title": "", "text": text, "partial": true, "author": ["name": o["author_name"] as? String ?? "", "handle": handle, "url": "https://x.com/\(handle)"]]) }
        }
        if host == "youtube.com" || host == "youtu.be" {
            return get(URL(string: "https://www.youtube.com/oembed?format=json&url=\(enc)")!) { d, _ in guard let o = json(d) else { return done(gone) }; let who = o["author_url"] as? String ?? ""
                get(u) { p, _ in let h = p.map { String(decoding: $0, as: UTF8.self) } ?? ""; var text = ""; if let r = h.range(of: "\"shortDescription\":\"(?:[^\"\\\\]|\\\\.)*\"", options: .regularExpression), let v = json(Data("{\(h[r])}".utf8))?["shortDescription"] as? String { text = v }
                    done(["site": "youtube", "url": u.absoluteString, "title": o["title"] as? String ?? "", "text": text, "published": meta(h, "datePublished") ?? "", "author": ["name": o["author_name"] as? String ?? "", "handle": URL(string: who)?.lastPathComponent.replacingOccurrences(of: "@", with: "") ?? "", "url": who], "media": (o["thumbnail_url"] as? String).map { [["url": $0]] } ?? []]) } }
        }
        var go = u; if host == "github.com" { let c = u.pathComponents.filter { $0 != "/" }; if c.count > 4, c[2] == "blob" { go = URL(string: "https://raw.githubusercontent.com/" + ([c[0], c[1]] + c[3...]).joined(separator: "/")) ?? u } else if c.count == 2 { go = URL(string: "https://raw.githubusercontent.com/\(c[0])/\(c[1])/HEAD/README.md") ?? u }
            if go != u { return get(go) { d, _ in guard let d, let t = String(data: d, encoding: .utf8) else { return done(gone) }; done(["site": "github", "url": u.absoluteString, "title": c.count == 2 ? c[1] : c.last!, "text": String(t.prefix(200_000)), "author": ["name": c[0], "handle": c[0], "url": "https://github.com/\(c[0])", "avatar": "https://avatars.githubusercontent.com/\(c[0])?s=96"]]) } } }
        get(go, 12 << 20) { d, code in
            guard let d else { return done(code == "403" || code == "429" ? ["error": "That site does not let apps read it. Open it in your browser and use the Moontide button there."] : gone) }
            let h = String(data: d, encoding: .utf8) ?? String(decoding: d, as: UTF8.self); guard h.contains("<") else { return done(["site": host, "url": u.absoluteString, "title": u.lastPathComponent, "text": String(h.prefix(200_000))]) }
            var codes: [String] = []; if let r = try? NSRegularExpression(pattern: "<pre\\b[^>]*>([\\s\\S]*?)</pre>", options: .caseInsensitive) { for m in r.matches(in: h, range: NSRange(h.startIndex..., in: h)).prefix(30) { let raw = decode(cut(cut((h as NSString).substring(with: m.range(at: 1)), "<br\\s*/?>", "\n"), "<[^>]+>")).trimmingCharacters(in: .whitespacesAndNewlines); if raw.count > 24 { codes.append(raw) } } }
            let main = [first(h, "(<article\\b[\\s\\S]*</article>)"), first(h, "(<main\\b[\\s\\S]*</main>)")].compactMap { $0 }.first { plain($0).count > 200 } ?? h, who = meta(h, "author") ?? meta(h, "article:author") ?? ""
            var o: [String: Any] = ["site": host, "url": first(h, "<link[^>]+rel=[\"']canonical[\"'][^>]+href=[\"']([^\"']+)") ?? u.absoluteString, "title": meta(h, "og:title") ?? first(h, "<title[^>]*>([^<]*)") ?? "", "text": String(plain(main).prefix(200_000)), "codes": codes, "published": meta(h, "article:published_time") ?? ""]
            if !who.isEmpty, !who.hasPrefix("http") { o["author"] = ["name": who, "handle": "", "url": ""] }; if let i = meta(h, "og:image"), safe(i) != nil { o["media"] = [["url": i]] }; done(o)
        }
    }
}

// Browsers the person has let in. A browser may add prompts and see folder names, nothing more.
final class Doorman: NSObject {
    struct Friend { let name: String, hash: String, since: Double }
    private(set) var friends: [Friend] = []; let file: URL; private var asking = false, asked = Date.distantPast
    init(_ base: URL) { file = base.appendingPathComponent("browsers.json"); super.init(); if let d = try? Data(contentsOf: file), let a = try? JSONSerialization.jsonObject(with: d) as? [[String: Any]] { friends = a.compactMap { guard let h = $0["hash"] as? String else { return nil }; return Friend(name: $0["name"] as? String ?? "Browser", hash: h, since: $0["since"] as? Double ?? 0) } } }
    private func keep() { if let d = try? JSONSerialization.data(withJSONObject: friends.map { ["name": $0.name, "hash": $0.hash, "since": $0.since] as [String: Any] }) { try? d.write(to: file, options: .atomic); try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: file.path) } }
    func knows(_ t: String?) -> Bool { guard let t, t.hasPrefix("Bearer "), t.count > 40 else { return false }; let h = sha(Data(t.dropFirst(7).utf8)); return friends.contains { $0.hash == h } }
    func forget(_ since: Double) { friends.removeAll { $0.since == since }; keep() }
    private var pending: (String, String, (String?) -> Void)?
    func ask(_ name: String, _ code: String, _ done: @escaping (String?) -> Void) {
        guard !asking, Date().timeIntervalSince(asked) > 2, code.range(of: "^\\d{4}$", options: .regularExpression) != nil else { return done(nil) }
        asking = true; pending = (String(name.filter { $0.isLetter || $0.isNumber || " .-".contains($0) }.prefix(30)), code, done); perform(#selector(show), with: nil, afterDelay: 0)
    }
    @objc private func show() {
        guard let (name, code, done) = pending else { return }; pending = nil; var yes = env["MOONTIDE_PAIR"] == code // tests only
        if env["MOONTIDE_PAIR"] == nil { let a = NSAlert(); a.messageText = "Let \(name.isEmpty ? "a browser" : name) send prompts to Moontide?"; a.informativeText = "Only allow this if your browser shows the code \(code).\n\nIt will be able to add prompts and see your folder names. It cannot read your prompts."; a.addButton(withTitle: "Allow"); a.addButton(withTitle: "Not Now"); NSApp.activate(ignoringOtherApps: true); a.window.level = .floating; yes = a.runModal() == .alertFirstButtonReturn }
        asking = false; asked = Date(); guard yes else { return done(nil) }
        let t = (0..<32).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined(); friends.append(Friend(name: name.isEmpty ? "Browser" : name, hash: sha(Data(t.utf8)), since: stampNow())); keep(); done(t)
    }
}

// Turns a capture into a prompt waiting in a bottle, and fetches its pictures afterwards.
final class Catcher {
    let lib: Library, media: Media; private var busy = false, tries: [String: Int] = [:], timer: Timer?
    init(_ l: Library, _ m: Media) { lib = l; media = m; timer = Timer.scheduledTimer(withTimeInterval: 90, repeats: true) { [weak self] _ in self?.fetch() } }
    private func s(_ v: Any?, _ n: Int) -> String { String((v as? String ?? "").replacingOccurrences(of: "\0", with: "").prefix(n)) }
    private func web(_ v: Any?) -> String { let t = s(v, 2000); guard let u = URL(string: t), ["https", "http"].contains(u.scheme ?? ""), u.host != nil else { return "" }; return t }
    private func person(_ v: Any?) -> [String: Any]? { guard let d = v as? [String: Any] else { return nil }; let h = s(d["handle"], 60).replacingOccurrences(of: "@", with: ""), n = s(d["name"], 120); return h.isEmpty && n.isEmpty ? nil : ["name": n, "handle": h, "url": web(d["url"]), "avatar": web(d["avatar"])] }
    static func squash(_ t: String) -> String { t.lowercased().components(separatedBy: CharacterSet.alphanumerics.inverted).joined() }
    var prefs: [String: Any] { (lib.data["prefs"] as? [String: Any])?["main"] as? [String: Any] ?? [:] }
    var paused: Bool { prefs["pauseSaving"] as? Bool == true }

    func take(_ c: [String: Any], from: String) throws -> [String: Any] {
        guard !paused else { throw Runner.Trouble.say("Saving is paused in Moontide.") }
        let cid = s(c["cid"], 64), body = s(c["body"], 400_000).trimmingCharacters(in: .whitespacesAndNewlines), src = c["source"] as? [String: Any] ?? [:], pics = (c["media"] as? [[String: Any]] ?? []).prefix(12)
        guard cid.range(of: "^[A-Za-z0-9_-]{8,64}$", options: .regularExpression) != nil, !body.isEmpty || !pics.isEmpty else { throw Runner.Trouble.say("There was nothing to save.") }
        var d = lib.data, ps = d["prompts"] as? [String: Any] ?? [:], bits = d["bits"] as? [String: Any] ?? [:]; let now = stampNow(), site = s(src["site"], 60), url = web(src["url"]), mark = Catcher.squash(body), piece = c["kind"] as? String == "fragment"
        let mine = ps.values.compactMap { $0 as? [String: Any] }.first { $0["cid"] as? String == cid }
        if mine == nil, c["again"] as? Bool != true { // the same words from the same place are already here
            if piece { if let b = bits.values.compactMap({ $0 as? [String: Any] }).first(where: { $0["deleted"] as? Bool != true && ($0["cid"] as? String == cid || Catcher.squash($0["text"] as? String ?? "") == mark) }) { return ["id": b["id"] ?? "", "dup": true, "kind": "fragment"] } }
            else if let p = ps.values.compactMap({ $0 as? [String: Any] }).first(where: { p in p["deleted"] as? Bool != true && !mark.isEmpty && Catcher.squash((p["source"] as? [String: Any])?["original"] as? String ?? p["body"] as? String ?? "") == mark && ((p["source"] as? [String: Any])?["url"] as? String == url || mark.count > 80) }) { return ["id": p["id"] ?? "", "dup": true, "title": p["title"] ?? ""] }
        }
        if let m = mine, m["deleted"] as? Bool == true || (m["updated"] as? Double ?? 0) > (m["caughtAt"] as? Double ?? 0) + 1 { return ["id": m["id"] ?? "", "dup": true, "title": m["title"] ?? ""] } // already edited here, so leave it alone
        var source: [String: Any] = ["site": site, "url": url, "id": s(src["id"], 80), "original": body, "post": s(src["post"], 400_000), "title": s(src["title"], 300), "captured": min(c["captured"] as? Double ?? now, now), "partial": src["partial"] as? Bool ?? false, "app": from]
        if let t = src["published"] as? Double, t > 0, t < now + 864e5 { source["published"] = t }
        if let a = person(src["author"]) { source["author"] = a }; if let a = person(src["sharedBy"]) { source["sharedBy"] = a }
        source["parts"] = (src["parts"] as? [[String: Any]] ?? []).prefix(60).map { ["id": s($0["id"], 80), "url": web($0["url"]), "text": s($0["text"], 40_000)] }; source["links"] = (src["links"] as? [String] ?? []).prefix(12).map { web($0) }.filter { !$0.isEmpty }
        if let q = src["quoted"] as? [String: Any] { source["quoted"] = ["url": web(q["url"]), "text": s(q["text"], 40_000), "author": person(q["author"]) ?? [:]] as [String: Any] }
        var settings: [String: String] = [:]; for (k, v) in (c["settings"] as? [String: Any] ?? [:]).prefix(20) { settings[s(k, 40)] = s(v, 400) }
        var people = d["people"] as? [String: Any] ?? [:]
        for a in [source["author"], source["sharedBy"], (source["quoted"] as? [String: Any])?["author"]].compactMap({ $0 as? [String: Any] }) { let h = (a["handle"] as? String ?? ""), key = "\(site):\((h.isEmpty ? a["name"] as? String ?? "" : h).lowercased())"; guard !h.isEmpty || a["name"] as? String != "" else { continue }
            var p = people[key] as? [String: Any] ?? ["id": key, "site": site, "fav": false, "notes": "", "first": now]; if p["deleted"] as? Bool == true { p = ["id": key, "site": site, "fav": false, "notes": "", "first": now] }
            for k in ["name", "handle", "url"] { if let v = a[k] as? String, !v.isEmpty { p[k] = v } }; if let v = a["avatar"] as? String, !v.isEmpty, v != p["avatarFrom"] as? String { p["avatarUrl"] = v }; p["m"] = now; people[key] = p }
        let title = s(c["title"], 140), id = mine?["id"] as? String ?? newId()
        if piece { bits[id] = ["id": id, "cid": cid, "name": title.isEmpty ? String(body.prefix(50)) : title, "text": body, "purpose": s(c["purpose"], 40), "source": source, "created": now, "m": now] as [String: Any] }
        else {
            let f = s(c["folder"], 80), folders = d["folders"] as? [String: Any] ?? [:], ok = { (i: String) in (folders[i] as? [String: Any]).map { $0["deleted"] as? Bool != true } ?? false }, home = prefs["captureFolder"] as? String ?? "", agent = s(c["agent"], 80)
            // A chosen folder brings its island along. Otherwise the island that was asked for, the one set for captures, or the one the person is on.
            let isles = d["islands"] as? [String: Any] ?? [:], there = { (i: String) in i != "hollow" && ((isles[i] as? [String: Any]).map { $0["deleted"] as? Bool != true && $0["archived"] as? Bool != true } ?? firstIslands.contains { $0.0 == i }) }, asked = s(c["island"], 40)
            let folder = ok(f) ? f : asked.isEmpty && ok(home) ? home : "", placed = (folders[folder] as? [String: Any]).map { $0["island"] as? String ?? "home" }, island = placed ?? [asked, prefs["captureIsland"] as? String ?? "", prefs["isle"] as? String ?? ""].first { !$0.isEmpty && there($0) } ?? "home"
            var shots: [[String: Any]] = []; for m in pics { let u = web(m["url"]); if Page.safe(u) != nil { shots.append(["url": u, "alt": s(m["alt"], 4000), "role": s(m["role"], 12).isEmpty ? "example" : s(m["role"], 12), "from": "source", "video": web(m["video"])]) } else if let i = m["id"] as? String, media.file(i) != nil { shots.append(["id": i, "w": m["w"] ?? 0, "h": m["h"] ?? 0, "type": s(m["type"], 30), "role": "example"]) } }
            ps[id] = ["id": id, "cid": cid, "title": title, "body": body, "folder": folder.isEmpty ? NSNull() : folder as Any, "island": island, "tags": (c["tags"] as? [String] ?? []).prefix(8).map { s($0, 30) }, "fav": c["fav"] as? Bool ?? false, "created": now, "updated": now, "caughtAt": now, "copies": 0, "m": now, "inbox": now, "source": source, "settings": settings, "media": shots, "agents": agent.isEmpty ? [] : [["id": agent, "note": ""]], "readPictures": body.isEmpty || c["readPictures"] as? Bool == true] as [String: Any]
        }
        for (k, v) in ["prompts": ps, "people": people, "bits": bits] { d[k] = v }; try lib.write(d); fetch(); return ["id": id, "title": title, "kind": piece ? "fragment" : "prompt"]
    }
    func known(_ urls: [String]) -> [String] { let have = Set((lib.data["prompts"] as? [String: Any] ?? [:]).values.compactMap { p -> String? in guard let p = p as? [String: Any], p["deleted"] as? Bool != true else { return nil }; return (p["source"] as? [String: Any])?["url"] as? String }); return urls.filter(have.contains) }

    // Pictures and portraits come in after the words are safe. What fails is tried again later.
    func fetch() {
        guard !busy, !paused else { return }
        for (pid, any) in lib.data["prompts"] as? [String: Any] ?? [:] { guard let p = any as? [String: Any], p["deleted"] as? Bool != true, let ms = p["media"] as? [[String: Any]] else { continue }
            for m in ms where m["id"] == nil { if let u = m["url"] as? String, tries[u, default: 0] < 3, let link = Page.safe(u) { return pull(link, u) { got in self.edit("prompts", pid) { q in guard var list = q["media"] as? [[String: Any]], let i = list.firstIndex(where: { $0["url"] as? String == u && $0["id"] == nil }) else { return false }; for (k, v) in got { list[i][k] = v }; q["media"] = list; return true }
                if p["readPictures"] as? Bool == true, let i = got["id"] as? String, let f = self.media.file(i), let d = try? Data(contentsOf: f) { Media.words(d) { t in guard t.count > 12 else { return }; self.edit("prompts", pid) { q in var src = q["source"] as? [String: Any] ?? [:]; let had = src["ocr"] as? String ?? ""; guard !had.contains(t) else { return false }; src["ocr"] = had.isEmpty ? t : had + "\n\n" + t; q["source"] = src; return true } } } } } } }
        for (pid, any) in lib.data["people"] as? [String: Any] ?? [:] { guard let p = any as? [String: Any], p["deleted"] as? Bool != true, let u = p["avatarUrl"] as? String, tries[u, default: 0] < 3, let link = Page.safe(u) else { continue }; return pull(link, u) { got in self.edit("people", pid) { q in q["avatar"] = got["id"]; q["avatarFrom"] = u; q["avatarUrl"] = nil; return true } } }
    }
    private func pull(_ link: URL, _ key: String, _ done: @escaping ([String: Any]) -> Void) { busy = true; tries[key, default: 0] += 1; Page.get(link) { d, _ in self.busy = false; if let d, let got = self.media.add(d) { done(got) }; DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { self.fetch() } } }
    private func edit(_ kind: String, _ id: String, _ f: (inout [String: Any]) -> Bool) { var d = lib.data, k = d[kind] as? [String: Any] ?? [:]; guard var p = k[id] as? [String: Any], p["deleted"] as? Bool != true, f(&p) else { return }; p["m"] = max(stampNow(), (p["m"] as? Double ?? 0) + 1); k[id] = p; d[kind] = k; try? lib.write(d) }
}

// The islands that exist before anything is stored about them, in order. The same list is in web/js/isles.js.
let firstIslands = [("home", "Moonlit Cove"), ("snow", "Snowfall Bay"), ("observatory", "Celestial Observatory"), ("harbor", "Lantern Harbor"), ("garden", "Cloud Garden"), ("lagoon", "Coral Lagoon")]
