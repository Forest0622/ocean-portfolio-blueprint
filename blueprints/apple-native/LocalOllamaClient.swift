import Foundation
import Observation
#if canImport(Darwin)
import Darwin
#endif

enum OllamaHostKind: String, CaseIterable, Identifiable {
    case auto = "auto"
    case mac = "mac"
    case windows = "windows"
    case remote = "remote"

    var id: String { rawValue }

    var label: String {
        switch self {
        case .auto: return "自动"
        case .mac: return "Mac"
        case .windows: return "Windows"
        case .remote: return "其他"
        }
    }
}

struct DiscoveredOllamaHost: Identifiable, Hashable, Sendable {
    let origin: String
    let host: String
    let hostname: String?
    let isLocalhost: Bool
    let isOnline: Bool
    let models: [String]
    let latencyMs: Int?

    var id: String { origin }

    static func inferPlatform(host: String, hostname: String?, override: OllamaHostKind?, isLocalhost: Bool) -> OllamaHostKind {
        if isLocalhost {
            #if os(macOS)
            return .mac
            #else
            return .remote
            #endif
        }
        if let override, override != .auto {
            return override
        }
        let candidate = "\(host) \(hostname ?? "")".lowercased()
        if candidate.contains("macbook")
            || candidate.contains("imac")
            || candidate.contains("mac-")
            || candidate.contains("macmini")
            || candidate.contains("macstudio")
            || candidate.contains("mbp")
            || candidate.contains("mba")
            || candidate.contains("darwin")
            || candidate.hasSuffix(".local")
            || candidate.contains(".local ") {
            return .mac
        }
        if candidate.contains("win")
            || candidate.contains("desktop-")
            || candidate.contains("laptop-")
            || candidate.contains("surface")
            || candidate.contains("-pc") {
            return .windows
        }
        return .remote
    }

    func resolvedPlatform(override: OllamaHostKind?) -> OllamaHostKind {
        Self.inferPlatform(host: host, hostname: hostname, override: override, isLocalhost: isLocalhost)
    }

    func title(override: OllamaHostKind?) -> String {
        if isLocalhost {
            #if os(macOS)
            return "本机 Mac"
            #else
            return "本机"
            #endif
        }
        switch resolvedPlatform(override: override) {
        case .mac: return "Mac"
        case .windows: return "Windows"
        case .remote, .auto: return "局域网电脑"
        }
    }

    func symbolName(override: OllamaHostKind?) -> String {
        if isLocalhost { return "apple.logo" }
        switch resolvedPlatform(override: override) {
        case .mac: return "apple.logo"
        case .windows: return "desktopcomputer"
        case .remote, .auto: return "desktopcomputer"
        }
    }

    var subtitleText: String {
        if isLocalhost { return "127.0.0.1:11434" }
        var parts: [String] = []
        if let hostname, !hostname.isEmpty, hostname.lowercased() != host.lowercased() {
            parts.append(hostname)
        }
        parts.append(host)
        if let latencyMs, isOnline {
            parts.append("\(latencyMs)ms")
        }
        return parts.joined(separator: " · ")
    }

    var badgeText: String {
        if !isOnline { return "离线" }
        if models.isEmpty { return "无模型" }
        return "\(models.count) 个模型"
    }
}

/// Dedicated local/LAN Ollama engine for console-only Knowledge Base AI tasks.
/// Strictly isolated from the public website's cloud AI configuration so local Ollama
/// NEVER affects or breaks public visitor chat on Vercel.
@MainActor
@Observable
final class LocalOllamaStore {
    static let shared = LocalOllamaStore()

    private let urlKey = "deepbridge.localOllama.baseURL"
    private let modelKey = "deepbridge.localOllama.selectedModel"
    private let preferKey = "deepbridge.localOllama.preferForKb"
    private let hostKindsKey = "deepbridge.localOllama.hostKinds"
    private let savedHostsKey = "deepbridge.localOllama.savedHosts"

    /// Dedicated proxy-free session for LAN/loopback Ollama discovery and inference.
    /// Bypassing system HTTP proxies guarantees 192.168.x.x / 127.0.0.1 never gets routed through Clash/Surge.
    private static let lanSession: URLSession = {
        let cfg = URLSessionConfiguration.ephemeral
        cfg.waitsForConnectivity = false
        cfg.connectionProxyDictionary = [:]
        cfg.requestCachePolicy = .reloadIgnoringLocalCacheData
        cfg.urlCache = nil
        return URLSession(configuration: cfg)
    }()

    private static let scanSession: URLSession = {
        let cfg = URLSessionConfiguration.ephemeral
        cfg.waitsForConnectivity = false
        cfg.connectionProxyDictionary = [:]
        cfg.timeoutIntervalForRequest = 0.75
        cfg.timeoutIntervalForResource = 1.1
        cfg.httpMaximumConnectionsPerHost = 1
        cfg.requestCachePolicy = .reloadIgnoringLocalCacheData
        cfg.urlCache = nil
        return URLSession(configuration: cfg)
    }()

    var baseURL: String {
        didSet {
            let trimmed = baseURL.trimmingCharacters(in: .whitespacesAndNewlines)
            if trimmed.isEmpty {
                UserDefaults.standard.set("", forKey: urlKey)
            } else {
                let clean = Self.normalizeOrigin(trimmed)
                UserDefaults.standard.set(clean, forKey: urlKey)
            }
            detectedHostname = nil
        }
    }

    var selectedModel: String {
        didSet {
            UserDefaults.standard.set(selectedModel, forKey: modelKey)
        }
    }

    var preferLocalForKb: Bool {
        didSet {
            UserDefaults.standard.set(preferLocalForKb, forKey: preferKey)
        }
    }

    var hostKindsMap: [String: String] = [:]
    var savedHostOrigins: [String] = []
    var discoveredHosts: [DiscoveredOllamaHost] = []
    var isScanningLan: Bool = false
    var scanProgress: Double = 0
    var scanSummaryText: String?
    var localSubnetLabel: String?
    var detectedHostname: String?
    var checking: Bool = false
    var isAvailable: Bool = false
    var models: [String] = []
    var lastError: String?

    private var scanTask: Task<Void, Never>?

    private init() {
        let savedUrl = UserDefaults.standard.string(forKey: urlKey)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        #if os(iOS)
        // iPhone/iPad cannot reach local 127.0.0.1; leave empty until user picks a discovered LAN computer
        let isSavedLoopback = savedUrl.contains("127.0.0.1") || savedUrl.lowercased().contains("localhost")
        self.baseURL = (savedUrl.isEmpty || isSavedLoopback) ? "" : savedUrl
        #else
        self.baseURL = savedUrl.isEmpty ? "http://127.0.0.1:11434" : savedUrl
        #endif
        self.selectedModel = UserDefaults.standard.string(forKey: modelKey) ?? ""
        if UserDefaults.standard.object(forKey: preferKey) == nil {
            self.preferLocalForKb = true
        } else {
            self.preferLocalForKb = UserDefaults.standard.bool(forKey: preferKey)
        }
        self.hostKindsMap = (UserDefaults.standard.dictionary(forKey: hostKindsKey) as? [String: String]) ?? [:]
        self.savedHostOrigins = (UserDefaults.standard.stringArray(forKey: savedHostsKey) ?? [])
            .map { Self.normalizeOrigin($0) }
            .filter { !$0.contains("127.0.0.1") && !$0.lowercased().contains("localhost") }
    }

    var hasConfiguredHost: Bool {
        !baseURL.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    var currentHost: String {
        guard hasConfiguredHost else { return "" }
        let origin = Self.normalizeOrigin(baseURL)
        return (URL(string: origin)?.host ?? "").lowercased()
    }

    var isLoopbackHost: Bool {
        let h = currentHost.trimmingCharacters(in: CharacterSet(charactersIn: "[]"))
        return h == "127.0.0.1" || h == "localhost" || h == "::1" || h == "0.0.0.0"
    }

    func hostKindOverride(for host: String) -> OllamaHostKind? {
        guard let raw = hostKindsMap[host.lowercased()] else { return nil }
        return OllamaHostKind(rawValue: raw)
    }

    var selectedHostKind: OllamaHostKind {
        get {
            guard !currentHost.isEmpty,
                  let raw = hostKindsMap[currentHost],
                  let kind = OllamaHostKind(rawValue: raw) else {
                return .auto
            }
            return kind
        }
        set {
            guard !currentHost.isEmpty else { return }
            if newValue == .auto {
                hostKindsMap.removeValue(forKey: currentHost)
            } else {
                hostKindsMap[currentHost] = newValue.rawValue
            }
            UserDefaults.standard.set(hostKindsMap, forKey: hostKindsKey)
        }
    }

    /// Infer Mac vs Windows from host/reverse-DNS when set to `.auto`
    var inferredPlatformLabel: String {
        if !hasConfiguredHost {
            return "局域网"
        }
        if isLoopbackHost {
            #if os(macOS)
            return "本机 Mac"
            #else
            return "本机"
            #endif
        }
        switch DiscoveredOllamaHost.inferPlatform(
            host: currentHost,
            hostname: detectedHostname,
            override: selectedHostKind,
            isLocalhost: false
        ) {
        case .mac:
            return "Mac"
        case .windows:
            return "Windows"
        case .remote, .auto:
            return "局域网电脑"
        }
    }

    /// e.g. "本机 Mac Ollama" / "Mac Ollama" / "Windows Ollama"
    var displayTitle: String {
        "\(inferredPlatformLabel) Ollama"
    }

    /// Concise host tag for remote connections, e.g. "MacBook.local · 192.168.1.12" or "192.168.1.12"
    var remoteHostTag: String {
        guard hasConfiguredHost, !isLoopbackHost else { return currentHost }
        if let name = detectedHostname, !name.isEmpty, name.lowercased() != currentHost {
            return "\(name) · \(currentHost)"
        }
        return currentHost
    }

    var statusLineText: String {
        if isScanningLan {
            let pct = Int((scanProgress * 100).rounded())
            return "正在扫描局域网 (\(pct)%)"
        }
        if checking {
            return "正在连接…"
        }
        if isAvailable {
            return isLoopbackHost
                ? "本机 Mac · \(models.count) 个模型"
                : "\(inferredPlatformLabel) · \(currentHost) · \(models.count) 个模型"
        }
        if !hasConfiguredHost {
            return "未连接设备"
        }
        return "\(inferredPlatformLabel) 离线"
    }

    var sectionHeaderTitle: String {
        "局域网设备"
    }

    private static func resolveReverseHostname(host: String) async -> String? {
        #if canImport(Darwin)
        await Task.detached(priority: .utility) {
            var hints = addrinfo(
                ai_flags: AI_NUMERICHOST,
                ai_family: AF_UNSPEC,
                ai_socktype: SOCK_STREAM,
                ai_protocol: 0,
                ai_addrlen: 0,
                ai_canonname: nil,
                ai_addr: nil,
                ai_next: nil
            )
            var res: UnsafeMutablePointer<addrinfo>?
            guard getaddrinfo(host, nil, &hints, &res) == 0, let info = res else {
                return nil
            }
            defer { freeaddrinfo(res) }
            var nameBuf = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            let status = getnameinfo(
                info.pointee.ai_addr,
                info.pointee.ai_addrlen,
                &nameBuf,
                socklen_t(nameBuf.count),
                nil,
                0,
                NI_NAMEREQD
            )
            guard status == 0 else { return nil }
            let utf8Bytes = nameBuf.prefix { $0 != 0 }.map { UInt8(bitPattern: $0) }
            let resolved = String(decoding: utf8Bytes, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
            return resolved.isEmpty ? nil : resolved
        }.value
        #else
        return nil
        #endif
    }

    static func isEmbeddingModel(_ name: String) -> Bool {
        let lower = name.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !lower.isEmpty else { return false }
        let markers = ["embed", "bge-", "m3e", "e5-", "rerank", "gte-"]
        return markers.contains { lower.contains($0) }
    }

    var chatModels: [String] {
        models.filter { !Self.isEmbeddingModel($0) }
    }

    var effectiveModel: String {
        if !selectedModel.isEmpty,
           !Self.isEmbeddingModel(selectedModel),
           (models.isEmpty || models.contains(selectedModel)) {
            return selectedModel
        }
        return Self.pickRecommendedModel(from: chatModels) ?? ""
    }

    static func normalizeOrigin(_ raw: String) -> String {
        var s = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        if s.isEmpty { return "http://127.0.0.1:11434" }
        if !s.contains("://") { s = "http://\(s)" }
        while s.hasSuffix("/") { s.removeLast() }
        if s.lowercased().hasSuffix("/v1") {
            s = String(s.dropLast(3))
        }
        return s
    }

    static func pickRecommendedModel(from list: [String]) -> String? {
        let pool = list.filter { !isEmbeddingModel($0) }
        guard !pool.isEmpty else { return nil }

        if let m = pool.first(where: { $0.lowercased().hasPrefix("qwen2.5:14b") }) { return m }
        if let m = pool.first(where: { $0.lowercased().hasPrefix("qwen2.5") }) { return m }
        if let m = pool.first(where: { $0.lowercased().hasPrefix("qwen3") }) { return m }
        if let m = pool.first(where: { $0.lowercased() == "deepseek-r1:8b" }) { return m }
        if let m = pool.first(where: {
            let l = $0.lowercased()
            return l.hasPrefix("qwen") || l.hasPrefix("deepseek") || l.hasPrefix("llama") || l.hasPrefix("gemma")
        }) {
            return m
        }
        return pool.first
    }

    // MARK: - Unified Transparent Auto-Fallback Executor

    struct AutoRouteOutcome<T> {
        let value: T
        let usedLocalOllama: Bool
        let fallbackNotice: String?
    }

    private static func shortErrorReason(_ error: Error) -> String {
        let raw = error.localizedDescription.trimmingCharacters(in: .whitespacesAndNewlines)
        let lower = raw.lowercased()
        if lower.contains("timed out") || lower.contains("timeout") {
            return "响应超时"
        }
        if lower.contains("could not connect") || lower.contains("offline") || lower.contains("connection") {
            return "无法连接"
        }
        return raw.count > 26 ? String(raw.prefix(26)) + "…" : (raw.isEmpty ? "请求异常" : raw)
    }

    func runAutoWithCloudFallback<T>(
        taskName: String,
        localAction: () async throws -> T,
        cloudAction: () async throws -> T
    ) async throws -> AutoRouteOutcome<T> {
        if await ensureAvailableForAutoUse() {
            do {
                let localValue = try await localAction()
                return AutoRouteOutcome(value: localValue, usedLocalOllama: true, fallbackNotice: nil)
            } catch {
                let reason = Self.shortErrorReason(error)
                let cloudValue = try await cloudAction()
                return AutoRouteOutcome(
                    value: cloudValue,
                    usedLocalOllama: false,
                    fallbackNotice: "\(displayTitle) 未响应（\(reason)），已自动改用云端 AI \(taskName)"
                )
            }
        }
        let cloudValue = try await cloudAction()
        return AutoRouteOutcome(value: cloudValue, usedLocalOllama: false, fallbackNotice: nil)
    }

    // MARK: - Probe Local / LAN Daemon

    private var lastProbedAt: Date?

    func ensureAvailableForAutoUse() async -> Bool {
        guard preferLocalForKb else { return false }
        if isAvailable && !effectiveModel.isEmpty {
            return true
        }
        if let last = lastProbedAt, Date().timeIntervalSince(last) < 30 {
            return isAvailable && !effectiveModel.isEmpty
        }
        await probe()
        return isAvailable && !effectiveModel.isEmpty
    }

    func probe() async {
        guard hasConfiguredHost else {
            isAvailable = false
            models = []
            lastError = nil
            return
        }
        checking = true
        lastError = nil
        lastProbedAt = Date()
        defer { checking = false }

        let origin = Self.normalizeOrigin(baseURL)
        let hostForLookup = currentHost
        if !isLoopbackHost {
            Task { [weak self] in
                let name = await Self.resolveReverseHostname(host: hostForLookup)
                await MainActor.run {
                    if self?.currentHost == hostForLookup {
                        self?.detectedHostname = name
                    }
                }
            }
        } else {
            detectedHostname = nil
        }

        let probeRes = await Self.probeSingleOrigin(origin, using: Self.lanSession, timeout: 3.0)
        if probeRes.isOnline {
            models = probeRes.models
            let usableChatModels = probeRes.models.filter { !Self.isEmbeddingModel($0) }
            isAvailable = !usableChatModels.isEmpty
            if !isLoopbackHost {
                rememberSavedHost(origin)
            }
            upsertDiscoveredHost(
                DiscoveredOllamaHost(
                    origin: origin,
                    host: hostForLookup,
                    hostname: detectedHostname,
                    isLocalhost: isLoopbackHost,
                    isOnline: true,
                    models: probeRes.models,
                    latencyMs: probeRes.latencyMs
                )
            )
            if probeRes.models.isEmpty {
                lastError = "\(displayTitle) 已运行，但尚未拉取任何模型（可先运行 ollama pull qwen2.5:7b）"
            } else if usableChatModels.isEmpty {
                lastError = "仅检测到向量模型，请拉取对话模型（如 ollama pull qwen2.5:7b）"
            } else if selectedModel.isEmpty || Self.isEmbeddingModel(selectedModel) || !usableChatModels.contains(selectedModel) {
                selectedModel = Self.pickRecommendedModel(from: usableChatModels) ?? usableChatModels[0]
            }
        } else {
            isAvailable = false
            models = []
            if isLoopbackHost {
                #if os(iOS)
                lastError = "手机端请点击「扫描」连接同一 Wi-Fi 下的 Mac 或 Windows"
                #else
                lastError = "未检测到本机 Mac Ollama（请启动 Ollama 应用或运行 ollama serve）"
                #endif
            } else {
                lastError = "无法连接到 \(displayTitle)（\(currentHost)），请确认同一局域网且电脑端已开启 OLLAMA_HOST=0.0.0.0"
            }
        }
    }

    // MARK: - One-Tap LAN Auto-Discovery (Zero Manual IP Setup)

    func selectHost(_ host: DiscoveredOllamaHost) {
        baseURL = host.origin
        detectedHostname = host.hostname
        models = host.models
        let usableChatModels = host.models.filter { !Self.isEmbeddingModel($0) }
        isAvailable = host.isOnline && !usableChatModels.isEmpty
        lastError = host.isOnline
            ? (usableChatModels.isEmpty ? "\(host.title(override: hostKindOverride(for: host.host))) 暂无可用对话模型（可运行 ollama pull qwen2.5:7b）" : nil)
            : "无法连接到 \(host.host)，请确认该电脑在线且已开启 OLLAMA_HOST=0.0.0.0"
        if !usableChatModels.isEmpty && (selectedModel.isEmpty || Self.isEmbeddingModel(selectedModel) || !usableChatModels.contains(selectedModel)) {
            selectedModel = Self.pickRecommendedModel(from: usableChatModels) ?? usableChatModels[0]
        }
        if !host.isLocalhost {
            rememberSavedHost(host.origin)
        }
        Task { await probe() }
    }

    #if os(macOS)
    func selectLocalhost() {
        baseURL = "http://127.0.0.1:11434"
        detectedHostname = nil
        Task { await probe() }
    }
    #endif

    func removeSavedHost(_ origin: String) {
        let clean = Self.normalizeOrigin(origin)
        savedHostOrigins.removeAll { $0 == clean }
        UserDefaults.standard.set(savedHostOrigins, forKey: savedHostsKey)
        discoveredHosts.removeAll { $0.origin == clean }
    }

    func cancelLanScan() {
        scanTask?.cancel()
        scanTask = nil
        isScanningLan = false
    }

    func scanLocalNetwork() {
        scanTask?.cancel()
        isScanningLan = true
        scanProgress = 0.02
        scanSummaryText = nil

        scanTask = Task { [weak self] in
            guard let self else { return }
            await self.runLanDiscoverySweep()
        }
    }

    private func rememberSavedHost(_ origin: String) {
        let clean = Self.normalizeOrigin(origin)
        guard !clean.contains("127.0.0.1"), !clean.lowercased().contains("localhost") else { return }
        if !savedHostOrigins.contains(clean) {
            savedHostOrigins.insert(clean, at: 0)
            if savedHostOrigins.count > 8 {
                savedHostOrigins = Array(savedHostOrigins.prefix(8))
            }
            UserDefaults.standard.set(savedHostOrigins, forKey: savedHostsKey)
        }
    }

    private func upsertDiscoveredHost(_ host: DiscoveredOllamaHost) {
        if let idx = discoveredHosts.firstIndex(where: { $0.origin == host.origin }) {
            discoveredHosts[idx] = host
        } else {
            discoveredHosts.append(host)
        }
        discoveredHosts.sort { a, b in
            if a.isLocalhost != b.isLocalhost { return a.isLocalhost }
            if a.isOnline != b.isOnline { return a.isOnline }
            if a.models.count != b.models.count { return a.models.count > b.models.count }
            return (a.latencyMs ?? 9999) < (b.latencyMs ?? 9999)
        }
    }

    private struct SingleProbeResult: Sendable {
        let isOnline: Bool
        let models: [String]
        let latencyMs: Int?
    }

    private nonisolated static func probeSingleOrigin(
        _ origin: String,
        using session: URLSession,
        timeout: TimeInterval
    ) async -> SingleProbeResult {
        guard let url = URL(string: "\(origin)/api/tags") else {
            return SingleProbeResult(isOnline: false, models: [], latencyMs: nil)
        }
        var req = URLRequest(url: url)
        req.timeoutInterval = timeout
        req.cachePolicy = .reloadIgnoringLocalCacheData

        let started = Date()
        do {
            let (data, response) = try await session.data(for: req)
            guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
                return SingleProbeResult(isOnline: false, models: [], latencyMs: nil)
            }
            struct TagItem: Decodable {
                let name: String?
                let model: String?
            }
            struct TagsResp: Decodable {
                let models: [TagItem]?
            }
            guard let decoded = try? JSONDecoder().decode(TagsResp.self, from: data),
                  decoded.models != nil else {
                return SingleProbeResult(isOnline: false, models: [], latencyMs: nil)
            }
            var seen = Set<String>()
            var names: [String] = []
            for item in decoded.models ?? [] {
                let raw = (item.name ?? item.model ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                if !raw.isEmpty && !seen.contains(raw) {
                    seen.insert(raw)
                    names.append(raw)
                }
            }
            let ms = max(1, Int(Date().timeIntervalSince(started) * 1000))
            return SingleProbeResult(isOnline: true, models: names, latencyMs: ms)
        } catch {
            return SingleProbeResult(isOnline: false, models: [], latencyMs: nil)
        }
    }

    private struct LocalSubnetInfo: Sendable {
        let prefix: String // e.g. "192.168.31."
        let selfIP: String // e.g. "192.168.31.88"
        let selfOctet: Int
    }

    private nonisolated static func detectPrimaryLanSubnet() -> LocalSubnetInfo? {
        #if canImport(Darwin)
        var ifaddrPtr: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&ifaddrPtr) == 0, let first = ifaddrPtr else { return nil }
        defer { freeifaddrs(first) }

        var candidates: [(priority: Int, info: LocalSubnetInfo)] = []
        var cursor: UnsafeMutablePointer<ifaddrs>? = first
        while let current = cursor {
            defer { cursor = current.pointee.ifa_next }
            let flags = Int32(current.pointee.ifa_flags)
            guard (flags & IFF_UP) != 0,
                  (flags & IFF_RUNNING) != 0,
                  (flags & IFF_LOOPBACK) == 0,
                  let addr = current.pointee.ifa_addr,
                  addr.pointee.sa_family == UInt8(AF_INET) else {
                continue
            }

            let ifName = String(cString: current.pointee.ifa_name)
            var ipBuf = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            guard getnameinfo(addr, socklen_t(addr.pointee.sa_len), &ipBuf, socklen_t(ipBuf.count), nil, 0, NI_NUMERICHOST) == 0 else {
                continue
            }
            let ipBytes = ipBuf.prefix { $0 != 0 }.map { UInt8(bitPattern: $0) }
            let ip = String(decoding: ipBytes, as: UTF8.self)
            let parts = ip.split(separator: ".").compactMap { Int($0) }
            guard parts.count == 4 else { continue }

            // Skip link-local 169.254.x.x and proxy fake-IP ranges (198.18.0.0/15)
            if parts[0] == 169 && parts[1] == 254 { continue }
            if parts[0] == 198 && (parts[1] == 18 || parts[1] == 19) { continue }
            if parts[0] == 127 { continue }

            let isPrivateLan = parts[0] == 192 && parts[1] == 168
                || parts[0] == 10
                || (parts[0] == 172 && (16...31).contains(parts[1]))
            guard isPrivateLan else { continue }

            let priority: Int
            if ifName == "en0" {
                priority = 0
            } else if ifName.hasPrefix("en") {
                priority = 1
            } else {
                priority = 2
            }
            let prefix = "\(parts[0]).\(parts[1]).\(parts[2])."
            candidates.append((priority, LocalSubnetInfo(prefix: prefix, selfIP: ip, selfOctet: parts[3])))
        }

        candidates.sort { $0.priority < $1.priority }
        return candidates.first?.info
        #else
        return nil
        #endif
    }

    private func runLanDiscoverySweep() async {
        defer {
            isScanningLan = false
            scanProgress = 1.0
        }

        // Phase 1: Priority tier (localhost on macOS + remembered hosts + currently selected host)
        var priorityOrigins: [String] = []
        #if os(macOS)
        priorityOrigins.append("http://127.0.0.1:11434")
        #endif
        if hasConfiguredHost && !isLoopbackHost {
            priorityOrigins.append(Self.normalizeOrigin(baseURL))
        }
        for saved in savedHostOrigins where !priorityOrigins.contains(saved) {
            priorityOrigins.append(saved)
        }

        var alreadyProbedHosts = Set<String>()
        for origin in priorityOrigins {
            if let h = URL(string: origin)?.host?.lowercased() {
                alreadyProbedHosts.insert(h)
            }
        }

        await withTaskGroup(of: DiscoveredOllamaHost?.self) { group in
            for origin in priorityOrigins {
                let hostStr = URL(string: origin)?.host?.lowercased() ?? origin
                let isLocal = hostStr == "127.0.0.1" || hostStr == "localhost"
                group.addTask {
                    let res = await Self.probeSingleOrigin(origin, using: Self.lanSession, timeout: 1.4)
                    let name = (!isLocal && res.isOnline) ? await Self.resolveReverseHostname(host: hostStr) : nil
                    return DiscoveredOllamaHost(
                        origin: origin,
                        host: hostStr,
                        hostname: name,
                        isLocalhost: isLocal,
                        isOnline: res.isOnline,
                        models: res.models,
                        latencyMs: res.latencyMs
                    )
                }
            }
            for await item in group {
                guard !Task.isCancelled, let item else { continue }
                upsertDiscoveredHost(item)
            }
        }

        guard !Task.isCancelled else { return }
        scanProgress = 0.12

        // Phase 2: Fast concurrent /24 Wi-Fi subnet sweep
        guard let subnet = Self.detectPrimaryLanSubnet() else {
            localSubnetLabel = nil
            let onlineCount = discoveredHosts.filter { $0.isOnline }.count
            scanSummaryText = onlineCount > 0
                ? "已检测已知设备，发现 \(onlineCount) 台在线 Ollama（当前未连局域网 Wi-Fi）"
                : "未检测到局域网 Wi-Fi，请连接同一 Wi-Fi 后重试"
            return
        }

        localSubnetLabel = "\(subnet.prefix)x"
        var targetIPs: [String] = []
        targetIPs.reserveCapacity(254)
        for octet in 1...254 {
            #if os(macOS)
            if octet == subnet.selfOctet { continue }
            #endif
            let ip = "\(subnet.prefix)\(octet)"
            if !alreadyProbedHosts.contains(ip) {
                targetIPs.append(ip)
            }
        }

        let total = max(1, targetIPs.count)
        let maxConcurrency = 36
        var nextIdx = 0
        var finished = 0

        await withTaskGroup(of: DiscoveredOllamaHost?.self) { group in
            let initialBatch = min(maxConcurrency, targetIPs.count)
            for _ in 0..<initialBatch {
                let ip = targetIPs[nextIdx]
                nextIdx += 1
                group.addTask {
                    let origin = "http://\(ip):11434"
                    let res = await Self.probeSingleOrigin(origin, using: Self.scanSession, timeout: 0.7)
                    guard res.isOnline else { return nil }
                    let name = await Self.resolveReverseHostname(host: ip)
                    return DiscoveredOllamaHost(
                        origin: origin,
                        host: ip,
                        hostname: name,
                        isLocalhost: false,
                        isOnline: true,
                        models: res.models,
                        latencyMs: res.latencyMs
                    )
                }
            }

            while let maybeHost = await group.next() {
                finished += 1
                scanProgress = 0.12 + 0.88 * (Double(finished) / Double(total))
                if let found = maybeHost {
                    rememberSavedHost(found.origin)
                    upsertDiscoveredHost(found)
                }
                if !Task.isCancelled && nextIdx < targetIPs.count {
                    let ip = targetIPs[nextIdx]
                    nextIdx += 1
                    group.addTask {
                        let origin = "http://\(ip):11434"
                        let res = await Self.probeSingleOrigin(origin, using: Self.scanSession, timeout: 0.7)
                        guard res.isOnline else { return nil }
                        let name = await Self.resolveReverseHostname(host: ip)
                        return DiscoveredOllamaHost(
                            origin: origin,
                            host: ip,
                            hostname: name,
                            isLocalhost: false,
                            isOnline: true,
                            models: res.models,
                            latencyMs: res.latencyMs
                        )
                    }
                }
            }
        }

        guard !Task.isCancelled else { return }

        // If iPhone/iPad has no host selected yet and found a single online LAN Ollama host, auto-connect it!
        let onlineLanHosts = discoveredHosts.filter { $0.isOnline && !$0.isLocalhost }
        let onlineAll = discoveredHosts.filter { $0.isOnline }
        #if os(iOS)
        if !hasConfiguredHost, let firstOnline = onlineLanHosts.first(where: { !$0.models.isEmpty }) ?? onlineLanHosts.first {
            selectHost(firstOnline)
        }
        #else
        if !isAvailable, let firstOnline = onlineAll.first(where: { !$0.models.isEmpty }) ?? onlineAll.first {
            selectHost(firstOnline)
        }
        #endif

        if onlineAll.isEmpty {
            scanSummaryText = "已扫描 \(subnet.prefix)x · 未发现开启局域网共享的 Ollama 设备"
        } else {
            scanSummaryText = "已扫描 \(subnet.prefix)x · 发现 \(onlineAll.count) 台在线 Ollama 设备"
        }
    }

    // MARK: - Direct Local Chat Completion

    struct ChatMsg: Encodable {
        let role: String
        let content: String
    }

    func chatCompletion(messages: [ChatMsg], temperature: Double = 0.35, maxTokens: Int = 2000, timeout: TimeInterval = 70) async throws -> (reply: String, latencyMs: Int) {
        let model = effectiveModel
        guard !model.isEmpty, !Self.isEmbeddingModel(model) else {
            throw BridgeAPIError.serverError("请先在设置中选择一个可用的 \(displayTitle) 对话模型")
        }

        let origin = Self.normalizeOrigin(baseURL)
        guard let url = URL(string: "\(origin)/v1/chat/completions") else {
            throw BridgeAPIError.serverError("Ollama 地址无效")
        }

        struct ReqBody: Encodable {
            let model: String
            let temperature: Double
            let max_tokens: Int
            let messages: [ChatMsg]
        }
        struct RespBody: Decodable {
            struct Choice: Decodable {
                struct Msg: Decodable { let content: String? }
                let message: Msg?
            }
            let choices: [Choice]?
        }

        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = timeout
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try JSONEncoder().encode(
            ReqBody(model: model, temperature: temperature, max_tokens: maxTokens, messages: messages)
        )

        let started = Date()
        let (data, response) = try await Self.lanSession.data(for: req)
        let latencyMs = Int(Date().timeIntervalSince(started) * 1000)

        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
            let body = String(data: data, encoding: .utf8) ?? ""
            throw BridgeAPIError.serverError("\(displayTitle) 返回错误：\(body.prefix(140))")
        }

        let decoded = try JSONDecoder().decode(RespBody.self, from: data)
        let rawContent = decoded.choices?.first?.message?.content?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        let cleaned = Self.stripReasoningTags(rawContent)
        guard !cleaned.isEmpty else {
            throw BridgeAPIError.serverError("\(displayTitle) 返回为空")
        }
        return (cleaned, latencyMs)
    }

    func testLocalPing() async throws -> String {
        let result = try await chatCompletion(
            messages: [
                ChatMsg(role: "system", content: "Reply in 1 short Chinese sentence confirming Ollama works."),
                ChatMsg(role: "user", content: "你好，请确认 \(displayTitle) 可以用于 Deep Bridge 控制台知识库整理。"),
            ],
            temperature: 0.4,
            maxTokens: 120,
            timeout: 25
        )
        return "\(displayTitle)（\(effectiveModel)）连通成功 \(result.latencyMs)ms：\(result.reply)"
    }

    // MARK: - Knowledge Base Local AI Operations (Zero Cloud Tokens)

    func generateKbDrafts(rawText: String, enforcePersona: Bool) async throws -> [GeneratedKbDraft] {
        let categories = KnowledgeEntry.canonicalCategories.joined(separator: "、")
        let personaRule = enforcePersona
            ? "回答必须使用 Caelsen 第三人称冷静工程人设，简洁自然、不油腻、不虚构。"
            : "回答客观准确、简洁自然。"
        let sys = """
        你是 Caelsen 个人官网知识库编排助手。请将用户素材拆分为 1~5 条高质量结构化问答 JSON 数组。
        分类必须从以下中选择：\(categories)。
        \(personaRule)
        只输出纯 JSON 数组，不要输出任何额外解释或 markdown。每项字段：
        {"category":"分类","title":"简短标题","questions":["中文问法1","中文问法2","English question"],"keywords":["关键词1","关键词2"],"answerZh":"中文回答","answerEn":"English answer"}
        """
        let result = try await chatCompletion(
            messages: [
                ChatMsg(role: "system", content: sys),
                ChatMsg(role: "user", content: rawText),
            ],
            temperature: 0.35,
            maxTokens: 2400,
            timeout: 75
        )

        struct RawItem: Decodable {
            let category: String?
            let title: String?
            let questions: [String]?
            let keywords: [String]?
            let answerZh: String?
            let answerEn: String?
        }

        let jsonStr = Self.extractJsonBlock(result.reply, expectingArray: true)
        guard let data = jsonStr.data(using: .utf8),
              let items = try? JSONDecoder().decode([RawItem].self, from: data),
              !items.isEmpty else {
            throw BridgeAPIError.serverError("\(displayTitle) 未返回标准 JSON 数组，可重试或换用 qwen2.5 模型。")
        }

        let nowTs = Int(Date().timeIntervalSince1970)
        return items.enumerated().compactMap { idx, item in
            let title = (item.title ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            let zh = (item.answerZh ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
            guard !title.isEmpty && !zh.isEmpty else { return nil }
            let cat = KnowledgeEntry.canonicalCategories.contains(item.category ?? "")
                ? (item.category ?? "个人故事")
                : "个人故事"
            return GeneratedKbDraft(
                id: "kb-ollama-\(nowTs)-\(idx)",
                category: cat,
                title: title,
                questions: (item.questions ?? [title]).filter { !$0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty },
                keywords: (item.keywords ?? []).filter { !$0.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty },
                answerZh: zh,
                answerEn: (item.answerEn ?? "").trimmingCharacters(in: .whitespacesAndNewlines),
                enabled: true,
                similarExisting: nil
            )
        }
    }

    func expandCacheSynonyms(record: CachedQaRecord) async throws -> [String] {
        let sys = """
        请为下面访客提问生成 5~8 条常见同义问法（中英文混合均可），用于提高问答缓存命中率。
        只输出纯 JSON 字符串数组，如 ["问法1","问法2"]，不要任何解释。
        """
        let userMsg = "原问题：\(record.question)\n参考回答：\(record.answer.prefix(240))"
        let result = try await chatCompletion(
            messages: [
                ChatMsg(role: "system", content: sys),
                ChatMsg(role: "user", content: userMsg),
            ],
            temperature: 0.35,
            maxTokens: 500,
            timeout: 65
        )
        let jsonStr = Self.extractJsonBlock(result.reply, expectingArray: true)
        guard let data = jsonStr.data(using: .utf8),
              let alts = try? JSONDecoder().decode([String].self, from: data) else {
            throw BridgeAPIError.serverError("\(displayTitle) 解析同义问法 JSON 失败")
        }
        return Array(Set(alts.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty && $0 != record.question }))
    }

    func refineCacheRecord(record: CachedQaRecord) async throws -> GeneratedKbDraft {
        let categories = KnowledgeEntry.canonicalCategories.joined(separator: "、")
        let sys = """
        请将这条访客高频问答精炼为一条 Caelsen 官网正式双语知识库条目（保持第三人称冷静工程口吻）。
        分类必须从以下中选择：\(categories)。
        只输出单个纯 JSON 对象，不要输出任何解释或 markdown：
        {"category":"分类","title":"简短标题","questions":["问法1","问法2","问法3"],"keywords":["关键词1","关键词2"],"answerZh":"中文标准回答","answerEn":"English standard answer"}
        """
        let userMsg = "访客问题：\(record.question)\n原回复：\(record.answer)"
        let result = try await chatCompletion(
            messages: [
                ChatMsg(role: "system", content: sys),
                ChatMsg(role: "user", content: userMsg),
            ],
            temperature: 0.35,
            maxTokens: 1500,
            timeout: 70
        )
        struct RawObj: Decodable {
            let category: String?
            let title: String?
            let questions: [String]?
            let keywords: [String]?
            let answerZh: String?
            let answerEn: String?
        }
        let jsonStr = Self.extractJsonBlock(result.reply, expectingArray: false)
        guard let data = jsonStr.data(using: .utf8),
              let obj = try? JSONDecoder().decode(RawObj.self, from: data) else {
            throw BridgeAPIError.serverError("\(displayTitle) 精炼结果解析失败")
        }
        let cat = KnowledgeEntry.canonicalCategories.contains(obj.category ?? "")
            ? (obj.category ?? "访客精选")
            : "访客精选"
        return GeneratedKbDraft(
            id: "kb-ollama-\(Int(Date().timeIntervalSince1970))",
            category: cat,
            title: (obj.title ?? record.question).trimmingCharacters(in: .whitespacesAndNewlines),
            questions: (obj.questions ?? [record.question]).filter { !$0.isEmpty },
            keywords: (obj.keywords ?? []).filter { !$0.isEmpty },
            answerZh: (obj.answerZh ?? record.answer).trimmingCharacters(in: .whitespacesAndNewlines),
            answerEn: (obj.answerEn ?? "").trimmingCharacters(in: .whitespacesAndNewlines),
            enabled: true,
            similarExisting: nil
        )
    }

    func scanOrganizerLocally(
        entries: [KnowledgeEntry],
        qaCache: [CachedQaRecord]
    ) async throws -> (absorptions: [CacheAbsorptionSuggestion], duplicates: [KbDuplicateMergeSuggestion]) {
        let entryMap = Dictionary(uniqueKeysWithValues: entries.map { ($0.id, $0) })
        let cacheMap = Dictionary(uniqueKeysWithValues: qaCache.map { ($0.id, $0) })

        var absorptions: [CacheAbsorptionSuggestion] = []
        let unaudited = qaCache.filter { $0.auditedAt == nil }.prefix(15)
        if !unaudited.isEmpty && !entries.isEmpty {
            let kbLines = entries.prefix(50).map { "[\($0.id)] (\($0.category)) \($0.title)" }.joined(separator: "\n")
            let cacheLines = unaudited.map { "[\($0.id)] 问：\($0.question)" }.joined(separator: "\n")
            let sys = """
            你是知识库整理助手。检查下面访客 QA 缓存中，有哪些其实与现有知识库条目表达的是同一个主题，可以被直接吸收为该条目的同义问法。
            只输出纯 JSON 数组（没有就输出 []），每项格式：
            {"cacheId":"缓存id","targetEntryId":"目标条目id","confidence":0.85,"reason":"简短理由","questionsToAdd":["问法"],"keywordsToAdd":["关键词"]}
            """
            let result = try await chatCompletion(
                messages: [
                    ChatMsg(role: "system", content: sys),
                    ChatMsg(role: "user", content: "现有知识库：\n\(kbLines)\n\n待审计缓存：\n\(cacheLines)"),
                ],
                temperature: 0.2,
                maxTokens: 1600,
                timeout: 60
            )
            struct RawAbs: Decodable {
                let cacheId: String
                let targetEntryId: String
                let confidence: Double?
                let reason: String?
                let questionsToAdd: [String]?
                let keywordsToAdd: [String]?
            }
            let jsonStr = Self.extractJsonBlock(result.reply, expectingArray: true)
            if let data = jsonStr.data(using: .utf8),
               let rawList = try? JSONDecoder().decode([RawAbs].self, from: data) {
                for raw in rawList {
                    guard let c = cacheMap[raw.cacheId], let e = entryMap[raw.targetEntryId] else { continue }
                    absorptions.append(
                        CacheAbsorptionSuggestion(
                            cacheId: c.id,
                            cacheQuestion: c.question,
                            cacheAltQuestions: c.altQuestions ?? [],
                            cacheAnswerPreview: String(c.answer.prefix(120)),
                            targetEntryId: e.id,
                            targetEntryTitle: e.title,
                            targetEntryCategory: e.category,
                            confidence: raw.confidence ?? 0.8,
                            reason: raw.reason ?? "语义与现有知识条目高度重合",
                            questionsToAdd: raw.questionsToAdd ?? [c.question],
                            keywordsToAdd: raw.keywordsToAdd ?? []
                        )
                    )
                }
            }
        }

        var duplicates: [KbDuplicateMergeSuggestion] = []
        if entries.count >= 2 {
            let kbLines = entries.prefix(60).map { "[\($0.id)] (\($0.category)) \($0.title) :: \($0.questions.prefix(2).joined(separator: "/"))" }.joined(separator: "\n")
            let sys = """
            你是知识库去重助手。请找出下面知识库条目中高度重复、建议合并的两两条目对（高置信度才输出）。
            只输出纯 JSON 数组（没有就输出 []），每项格式：
            {"primaryEntryId":"保留的主条目id","duplicateEntryId":"被合并的重复条目id","confidence":0.85,"reason":"简短理由"}
            """
            let result = try await chatCompletion(
                messages: [
                    ChatMsg(role: "system", content: sys),
                    ChatMsg(role: "user", content: kbLines),
                ],
                temperature: 0.2,
                maxTokens: 1400,
                timeout: 60
            )
            struct RawDup: Decodable {
                let primaryEntryId: String
                let duplicateEntryId: String
                let confidence: Double?
                let reason: String?
            }
            let jsonStr = Self.extractJsonBlock(result.reply, expectingArray: true)
            if let data = jsonStr.data(using: .utf8),
               let rawList = try? JSONDecoder().decode([RawDup].self, from: data) {
                for raw in rawList {
                    guard raw.primaryEntryId != raw.duplicateEntryId,
                          let primary = entryMap[raw.primaryEntryId],
                          let dup = entryMap[raw.duplicateEntryId] else { continue }
                    duplicates.append(
                        KbDuplicateMergeSuggestion(
                            id: "\(primary.id)__\(dup.id)",
                            primaryEntryId: primary.id,
                            primaryTitle: primary.title,
                            primaryCategory: primary.category,
                            primaryAnswerPreview: String(primary.answerZh.prefix(120)),
                            duplicateEntryId: dup.id,
                            duplicateTitle: dup.title,
                            duplicateCategory: dup.category,
                            duplicateAnswerPreview: String(dup.answerZh.prefix(120)),
                            confidence: raw.confidence ?? 0.8,
                            reason: raw.reason ?? "两条目问答主题高度重叠",
                            mergedQuestions: Array(Set(primary.questions + dup.questions)),
                            mergedKeywords: Array(Set(primary.keywords + dup.keywords))
                        )
                    )
                }
            }
        }

        return (absorptions, duplicates)
    }

    // MARK: - Console Visitor Reply Drafting & Translation (Zero Cloud Tokens)

    func draftVisitorReply(message: ContactRecord) async throws -> (subject: String, draft: String) {
        let hasCJK = message.message.unicodeScalars.contains { scalar in
            (0x4E00...0x9FFF).contains(scalar.value)
        }
        let isEnglish = !hasCJK
        let subject = isEnglish
            ? "Re: \(message.topic) — Caelsen"
            : "回复：\(message.topic) — Caelsen"

        let result = try await chatCompletion(
            messages: [
                ChatMsg(
                    role: "system",
                    content: "You are Caelsen drafting a polite, concise, engineering-minded email reply to a portfolio visitor. Reply in the same language as the visitor's message. Output ONLY the email body text, no markdown fences or subject line."
                ),
                ChatMsg(
                    role: "user",
                    content: "Visitor: \(message.name)\nTopic: \(message.topic)\nMessage:\n\(message.message)"
                ),
            ],
            temperature: 0.4,
            maxTokens: 1200,
            timeout: 65
        )
        let cleaned = result.reply
            .replacingOccurrences(of: "```", with: "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleaned.isEmpty else {
            throw BridgeAPIError.serverError("\(displayTitle) 返回回复草稿为空")
        }
        return (subject, cleaned)
    }

    func translateToEnglish(text: String) async throws -> String {
        let source = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !source.isEmpty else { return "" }
        let result = try await chatCompletion(
            messages: [
                ChatMsg(
                    role: "system",
                    content: "You are a concise, natural bilingual technical translator for Caelsen's personal engineering portfolio. Translate the provided Chinese text into crisp, idiomatic English. Preserve brand names, code identifiers, numbers, and line breaks. Output ONLY the translated English text with no quotes, markdown fences, or commentary."
                ),
                ChatMsg(role: "user", content: source),
            ],
            temperature: 0.25,
            maxTokens: 1200,
            timeout: 60
        )
        let cleaned = result.reply
            .replacingOccurrences(of: "```", with: "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleaned.isEmpty else {
            throw BridgeAPIError.serverError("\(displayTitle) 返回译文为空")
        }
        return cleaned
    }

    // MARK: - Helpers

    private static func stripReasoningTags(_ text: String) -> String {
        var result = text
        while let start = result.range(of: "<think>", options: .caseInsensitive),
              let end = result.range(of: "</think>", options: .caseInsensitive, range: start.upperBound..<result.endIndex) {
            result.removeSubrange(start.lowerBound..<end.upperBound)
        }
        return result.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    nonisolated static func extractJsonBlock(_ text: String, expectingArray: Bool) -> String {
        let stripped = text
            .replacingOccurrences(of: "```json", with: "")
            .replacingOccurrences(of: "```", with: "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        let openChar: Character = expectingArray ? "[" : "{"
        let closeChar: Character = expectingArray ? "]" : "}"
        if let first = stripped.firstIndex(of: openChar),
           let last = stripped.lastIndex(of: closeChar),
           first <= last {
            return String(stripped[first...last])
        }
        return stripped
    }
}
