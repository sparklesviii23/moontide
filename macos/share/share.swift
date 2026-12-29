import AppKit

// Share menu: hands a link or some text to Moontide, which shows it for review before keeping it.
// It has no network access and cannot see the library.
@objc(Share) final class Share: NSViewController {
    override func loadView() { view = NSView(frame: .zero) }
    override func viewDidAppear() {
        super.viewDidAppear()
        let items = (extensionContext?.inputItems as? [NSExtensionItem]) ?? [], group = DispatchGroup(), lock = NSLock()
        var link = "", text = items.compactMap { $0.attributedContentText?.string }.first ?? ""
        for p in items.flatMap({ $0.attachments ?? [] }) {
            if p.hasItemConformingToTypeIdentifier("public.url") {
                group.enter(); _ = p.loadObject(ofClass: URL.self) { u, _ in lock.lock(); if let u, u.scheme?.hasPrefix("http") == true { link = u.absoluteString }; lock.unlock(); group.leave() }
            } else if p.hasItemConformingToTypeIdentifier("public.plain-text") {
                group.enter(); _ = p.loadObject(ofClass: String.self) { s, _ in lock.lock(); if let s, !s.isEmpty { text = s }; lock.unlock(); group.leave() }
            }
        }
        group.notify(queue: .main) {
            if link.isEmpty, let u = URL(string: text.trimmingCharacters(in: .whitespacesAndNewlines)), u.scheme?.hasPrefix("http") == true { link = u.absoluteString; text = "" }
            var c = URLComponents(); c.scheme = "moontide"; c.host = "save"
            c.queryItems = [link.isEmpty ? nil : URLQueryItem(name: "url", value: link), text.isEmpty ? nil : URLQueryItem(name: "text", value: String(text.prefix(60000)))].compactMap { $0 }
            if let u = c.url, c.queryItems?.isEmpty == false { NSWorkspace.shared.open(u) }
            self.extensionContext?.completeRequest(returningItems: nil)
        }
    }
}
