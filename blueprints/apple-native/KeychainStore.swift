import Foundation
import Security

enum KeychainStore {
    private static let service = "dev.example.deepbridge.native"

    enum Key: String {
        case serverBaseURL = "server_base_url"
        case bridgeAppKey = "bridge_app_key"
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

    static var serverBaseURL: String {
        get {
            let stored = string(for: .serverBaseURL)?.trimmingCharacters(in: .whitespacesAndNewlines)
            if let stored, !stored.isEmpty {
                return stored.hasSuffix("/") ? String(stored.dropLast()) : stored
            }
            return defaultServerBaseURL
        }
        set {
            let normalized = newValue.trimmingCharacters(in: .whitespacesAndNewlines)
            let stripped = normalized.hasSuffix("/") ? String(normalized.dropLast()) : normalized
            set(stripped.isEmpty ? defaultServerBaseURL : stripped, for: .serverBaseURL)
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

    static var biometricLockEnabled: Bool {
        get { string(for: .biometricLockEnabled) == "1" }
        set { set(newValue ? "1" : nil, for: .biometricLockEnabled) }
    }
}
