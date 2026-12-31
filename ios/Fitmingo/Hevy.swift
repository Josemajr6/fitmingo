import AuthenticationServices
import CryptoKit
import Foundation
import Security

struct HevyError: Error { var status: Int, message = "" }

private struct Tokens: Codable { var access_token: String, refresh_token: String, expires: Date, username: String }

private enum Vault {
    private static var query: [CFString: Any] { [kSecClass: kSecClassGenericPassword, kSecAttrService: "com.giralabs.fitmingo.hevy", kSecAttrAccount: "tokens"] }
    static func read() -> Tokens? {
        var out: CFTypeRef?
        guard SecItemCopyMatching(query.merging([kSecReturnData: true]) { $1 } as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return nil }
        return try? JSONDecoder().decode(Tokens.self, from: data)
    }
    static func write(_ tokens: Tokens?) {
        SecItemDelete(query as CFDictionary)
        guard let tokens, let data = try? JSONEncoder().encode(tokens) else { return }
        SecItemAdd(query.merging([kSecValueData: data, kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]) { $1 } as CFDictionary, nil)
    }
}

/// Talks to Hevy directly. Our server is only used for the two sign-in steps that need the client secret.
actor Hevy {
    static let shared = Hevy()
    static var server: URL? { (Bundle.main.object(forInfoDictionaryKey: "ServerURL") as? String).flatMap { $0.isEmpty ? nil : URL(string: $0) } }
    private let session: URLSession = { let c = URLSessionConfiguration.ephemeral; c.timeoutIntervalForRequest = 25; return URLSession(configuration: c) }()
    private var tokens = Vault.read(), refreshing: Task<Void, Error>?

    var connected: Bool { tokens != nil }
    var username: String { tokens?.username ?? "" }

    func signOut() { tokens = nil; Vault.write(nil) }

    private func send(_ request: URLRequest) async throws -> Data {
        let data: Data, response: URLResponse
        do { (data, response) = try await session.data(for: request) } catch { throw HevyError(status: (error as? URLError)?.code == .notConnectedToInternet ? -1 : 0) }
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else { let said = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any]; throw HevyError(status: status, message: said?["error"] as? String ?? said?["message"] as? String ?? "") }
        return data
    }
    private func exchange(_ path: String, _ body: [String: String]) async throws {
        guard let server = Self.server else { throw HevyError(status: 503) }
        var r = URLRequest(url: server.appendingPathComponent(path)); r.httpMethod = "POST"
        r.setValue("application/json", forHTTPHeaderField: "Content-Type"); r.httpBody = try JSONEncoder().encode(body)
        struct Reply: Decodable { var access_token: String, refresh_token: String, expires_in: Double, username: String }
        let got = try JSONDecoder().decode(Reply.self, from: try await send(r))
        let new = Tokens(access_token: got.access_token, refresh_token: got.refresh_token, expires: .now + got.expires_in - 60, username: got.username.isEmpty ? username : got.username)
        tokens = new; Vault.write(new)
    }
    func finishSignIn(code: String, seal: String, verifier: String) async throws { try await exchange("api/app/token", ["code": code, "seal": seal, "verifier": verifier]) }

    /// Refresh tokens work once, so every caller waits for the same refresh.
    private func refresh() async throws {
        if let refreshing { return try await refreshing.value }
        guard let old = tokens else { throw HevyError(status: 401) }
        let task = Task { try await exchange("api/app/refresh", ["refresh_token": old.refresh_token]) }
        refreshing = task; defer { refreshing = nil }
        do { try await task.value } catch let e as HevyError where e.status == 401 { signOut(); throw e }
    }

    func call(_ path: String, method: String = "POST", body: Data? = nil) async throws -> Data {
        if tokens.map({ $0.expires < .now }) ?? false { try await refresh() }
        func attempt() async throws -> Data {
            guard let token = tokens?.access_token else { throw HevyError(status: 401) }
            var r = URLRequest(url: URL(string: "https://api.hevyapp.com/v1/" + path)!)
            r.setValue("Bearer " + token, forHTTPHeaderField: "Authorization"); r.setValue("application/json", forHTTPHeaderField: "Accept")
            if let body { r.httpMethod = method; r.httpBody = body; r.setValue("application/json", forHTTPHeaderField: "Content-Type") }
            return try await send(r)
        }
        do { return try await attempt() } catch let e as HevyError where e.status == 401 { try await refresh(); return try await attempt() }
    }

    /// Every page of a list, newest first, until `enough` says stop.
    func list(_ name: String, max: Int, size: Int = 10, enough: ([[String: Any]]) -> Bool = { _ in false }) async throws -> Data {
        var all: [[String: Any]] = []
        for page in 1...max {
            let data: Data
            do { data = try await call("\(name)?page=\(page)&pageSize=\(size)") } catch let e as HevyError where e.status == 404 { break }
            guard let reply = try JSONSerialization.jsonObject(with: data) as? [String: Any], let items = reply[name] as? [[String: Any]], !items.isEmpty else { break }
            all += items
            if page >= reply["page_count"] as? Int ?? 1 || enough(items) { break }
        }
        return try JSONSerialization.data(withJSONObject: all)
    }
}

/// Opens Hevy's own consent page in the system sign-in sheet. The app never sees a password.
@MainActor final class SignIn: NSObject, ASWebAuthenticationPresentationContextProviding {
    private var session: ASWebAuthenticationSession?
    enum Outcome { case done, cancelled, denied, failed }

    func run() async -> Outcome {
        guard let server = Hevy.server else { return .failed }
        let verifier = (0..<32).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined()
        let challenge = SHA256.hash(data: Data(verifier.utf8)).map { String(format: "%02x", $0) }.joined()
        let start = server.appendingPathComponent("api/login").appending(queryItems: [URLQueryItem(name: "challenge", value: challenge)])
        let back: URL? = await withCheckedContinuation { c in
            let s = ASWebAuthenticationSession(url: start, callbackURLScheme: "fitmingo") { url, _ in c.resume(returning: url) }
            s.presentationContextProvider = self; session = s
            if !s.start() { c.resume(returning: nil) }
        }
        guard let back else { return .cancelled }
        let q = Dictionary(URLComponents(url: back, resolvingAgainstBaseURL: false)?.queryItems?.map { ($0.name, $0.value ?? "") } ?? [], uniquingKeysWith: { a, _ in a })
        if q["error"] == "denied" { return .denied }
        guard let code = q["code"], let seal = q["seal"] else { return .failed }
        do { try await Hevy.shared.finishSignIn(code: code, seal: seal, verifier: verifier); return .done } catch { return .failed }
    }
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first ?? ASPresentationAnchor()
    }
}
