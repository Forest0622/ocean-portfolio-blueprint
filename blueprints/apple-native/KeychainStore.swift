import Foundation
import Security
import CryptoKit

enum KeychainStore {
    private static let service = "dev.example.deepbridge.native"

    enum Key: String {
        case serverBaseURL = "server_base_url"
        case bridgeAppKey = "bridge_app_key"
        case pairedDeviceToken = "paired_device_token"
        case snapshotKey = "offline_snapshot_key"
        case biometricLockEnabled = "biometric_lock_enabled"
    }

    static let defaultServerBaseURL = "https://your-domain.com"

    static func string(for key: Key) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key.rawValue,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var result: AnyObject?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        guard status == errSecSuccess, let data = result as? Data else {
            return nil
        }
        return String(data: data, encoding: .utf8)
    }

    static func set(_ value: String?, for key: Key) {
        let baseQuery: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: key.rawValue,
        ]

        let cleaned = value?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        if cleaned.isEmpty {
            SecItemDelete(baseQuery as CFDictionary)
            return
        }

        guard let data = cleaned.data(using: .utf8) else { return }
        let updateAttrs: [String: Any] = [kSecValueData as String: data]
        let status = SecItemUpdate(baseQuery as CFDictionary, updateAttrs as CFDictionary)
        if status == errSecItemNotFound {
            var addQuery = baseQuery
            addQuery[kSecValueData as String] = data
            addQuery[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            SecItemAdd(addQuery as CFDictionary, nil)
        }
    }

    static func normalizeServerURL(_ value: String?) -> String {
        var url = value?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        while url.hasSuffix("/") { url.removeLast() }
        return url.isEmpty ? defaultServerBaseURL : url
    }

    static var serverBaseURL: String {
        get { normalizeServerURL(string(for: .serverBaseURL)) }
        set {
            let normalized = normalizeServerURL(newValue)
            if normalized != serverBaseURL {
                clearOfflineBootstrap()
                pairedDeviceToken = ""
            }
            set(normalized, for: .serverBaseURL)
        }
    }

    static var bridgeAppKey: String {
        get {
            if let stored = string(for: .bridgeAppKey), !stored.isEmpty {
                return stored
            }
            if let bundled = Bundle.main.object(forInfoDictionaryKey: "BRIDGE_APP_KEY") as? String {
                let clean = bundled.trimmingCharacters(in: .whitespacesAndNewlines)
                if !clean.isEmpty && !clean.hasPrefix("$(") {
                    return clean
                }
            }
            return ""
        }
        set {
            set(newValue, for: .bridgeAppKey)
        }
    }

    static var pairedDeviceToken: String {
        get { string(for: .pairedDeviceToken) ?? "" }
        set { set(newValue, for: .pairedDeviceToken) }
    }

    static var hasNativeCredential: Bool {
        !pairedDeviceToken.isEmpty || !bridgeAppKey.isEmpty
    }

    static var biometricLockEnabled: Bool {
        get { string(for: .biometricLockEnabled) == "1" }
        set { set(newValue ? "1" : nil, for: .biometricLockEnabled) }
    }

    // MARK: - Encrypted Offline Snapshot Cache (Application Support)

    private static var offlineSnapshotURL: URL? {
        FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first?
            .appendingPathComponent("DeepBridge", isDirectory: true)
            .appendingPathComponent("bootstrap_snapshot.json")
    }

    private static func snapshotKey(create: Bool) -> SymmetricKey? {
        if let stored = string(for: .snapshotKey), let bytes = Data(base64Encoded: stored), bytes.count == 32 {
            return SymmetricKey(data: bytes)
        }
        guard create else { return nil }
        let key = SymmetricKey(size: .bits256)
        let encoded = key.withUnsafeBytes { Data($0).base64EncodedString() }
        set(encoded, for: .snapshotKey)
        return string(for: .snapshotKey) == encoded ? key : nil
    }

    static func saveOfflineBootstrap(_ data: Data) {
        guard let url = offlineSnapshotURL else { return }
        let dir = url.deletingLastPathComponent()
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        guard let key = snapshotKey(create: true),
              let sealed = try? AES.GCM.seal(data, using: key, authenticating: Data(serverBaseURL.utf8)).combined else { return }
        try? sealed.write(to: url, options: [.atomic, .completeFileProtection])
    }

    static func loadOfflineBootstrap() -> Data? {
        guard let url = offlineSnapshotURL else { return nil }
        guard let key = snapshotKey(create: false), let bytes = try? Data(contentsOf: url),
              let sealed = try? AES.GCM.SealedBox(combined: bytes) else { return nil }
        return try? AES.GCM.open(sealed, using: key, authenticating: Data(serverBaseURL.utf8))
    }

    static func clearOfflineBootstrap() {
        set(nil, for: .snapshotKey)
        guard let url = offlineSnapshotURL else { return }
        try? FileManager.default.removeItem(at: url)
    }
}
