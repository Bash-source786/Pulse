import Foundation
import Security

struct PulseDeviceClient {
    static let shared = PulseDeviceClient()
    private let service = "inc.pulse.operator.device"
    func saveToken(_ token: String) throws {
        let data = Data(token.utf8)
        let query: [String: Any] = [kSecClass as String:kSecClassGenericPassword,kSecAttrService as String:service,kSecAttrAccount as String:"device-token"]
        SecItemDelete(query as CFDictionary)
        var item = query; item[kSecValueData as String] = data
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary,nil)
        guard status == errSecSuccess else { throw NSError(domain:"PulseKeychain",code:Int(status)) }
    }
    func saveServer(_ server: String) {
        UserDefaults.standard.set(server, forKey: "pulse.server-url")
    }
    func readServer() -> String? {
        UserDefaults.standard.string(forKey: "pulse.server-url")
    }
    func revokeLiveActivityToken(activityID: String) async {
        guard let server = readServer(), let root = URL(string: server), let deviceToken = readToken(),
              let url = URL(string: root.absoluteString + "/api/devices/live-activity") else { return }
        var request = URLRequest(url: url)
        request.httpMethod = "DELETE"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(deviceToken)", forHTTPHeaderField: "Authorization")
        request.httpBody = try? JSONSerialization.data(withJSONObject: ["activityId": activityID])
        _ = try? await URLSession.shared.data(for: request)
    }
    func registerLiveActivityToken(_ tokenData: Data, activityID: String) async {
        guard let server = readServer(), let root = URL(string: server), let deviceToken = readToken() else { return }
        let pushToken = tokenData.map { String(format: "%02x", $0) }.joined()
        do {
            _ = try await post(
                root.appending(path: "api/devices/live-activity"),
                body: ["activityId": activityID, "pushToken": pushToken],
                token: deviceToken
            )
        } catch {
            // Registration can be retried when ActivityKit rotates the push token.
        }
    }
    func readToken() -> String? {
        let query: [String:Any] = [kSecClass as String:kSecClassGenericPassword,kSecAttrService as String:service,kSecAttrAccount as String:"device-token",kSecReturnData as String:true,kSecMatchLimit as String:kSecMatchLimitOne]
        var result: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary,&result) == errSecSuccess, let data = result as? Data else { return nil }
        return String(data:data,encoding:.utf8)
    }
    func pair(server: String, password: String) async throws {
        guard let root = URL(string:server), root.scheme == "https" else { throw NSError(domain:"Pulse",code:1,userInfo:[NSLocalizedDescriptionKey:"Use your HTTPS Pulse server URL."]) }
        let login = try await post(root.appending(path:"api/auth/login"),body:["password":password,"client":"native"],token:nil)
        guard let session = login["token"] as? String else { throw NSError(domain:"Pulse",code:2,userInfo:[NSLocalizedDescriptionKey:"Pulse did not return a session token."]) }
        let paired = try await post(root.appending(path:"api/devices/pair"),body:["name":ProcessInfo.processInfo.hostName,"platform":"ios"],token:session)
        guard let token = paired["deviceToken"] as? String else { throw NSError(domain:"Pulse",code:3,userInfo:[NSLocalizedDescriptionKey:"Pulse did not return a device credential."]) }
        try saveToken(token)
        saveServer(root.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/")))
        // iOS intentionally reports no arbitrary-app UI automation capability.
        let manifest: [String:Any] = ["deviceId":paired["deviceId"] as? String ?? "","platform":"ios","appVersion":"0.1.0","reportedAt":ISO8601DateFormatter().string(from:Date()),"capabilities":[] as [[String:Any]]]
        _ = try await post(root.appending(path:"api/devices/capabilities"),body:manifest,token:token)
    }
    private func post(_ url:URL,body:[String:Any],token:String?) async throws -> [String:Any] {
        var request=URLRequest(url:url);request.httpMethod="POST";request.setValue("application/json",forHTTPHeaderField:"Content-Type")
        if let token { request.setValue("Bearer \(token)",forHTTPHeaderField:"Authorization") }
        request.httpBody=try JSONSerialization.data(withJSONObject:body)
        let (data,response)=try await URLSession.shared.data(for:request)
        guard let http=response as? HTTPURLResponse,(200...299).contains(http.statusCode) else {
            let message=(try? JSONSerialization.jsonObject(with:data) as? [String:Any])?["error"] as? String ?? "Pulse server request failed."
            throw NSError(domain:"Pulse",code:(response as? HTTPURLResponse)?.statusCode ?? -1,userInfo:[NSLocalizedDescriptionKey:message])
        }
        return (try JSONSerialization.jsonObject(with:data)) as? [String:Any] ?? [:]
    }
}
