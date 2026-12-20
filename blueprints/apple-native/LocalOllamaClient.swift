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
        case .auto: return "自动识别"
        case .mac: return "Mac 端"
        case .windows: return "Windows 端"
        case .remote: return "远程主机"
        }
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

    var baseURL: String {
        didSet {
            let clean = Self.normalizeOrigin(baseURL)
            UserDefaults.standard.set(clean, forKey: urlKey)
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
    var detectedHostname: String?
    var checking: Bool = false
    var isAvailable: Bool = false
    var models: [String] = []
    var lastError: String?

    private init() {
        let savedUrl = UserDefaults.standard.string(forKey: urlKey)?.trimmingCharacters(in: .whitespacesAndNewlines)
        self.baseURL = (savedUrl?.isEmpty == false) ? savedUrl! : "http://127.0.0.1:11434"
        self.selectedModel = UserDefaults.standard.string(forKey: modelKey) ?? ""
        self.preferLocalForKb = UserDefaults.standard.bool(forKey: preferKey)
        self.hostKindsMap = (UserDefaults.standard.dictionary(forKey: hostKindsKey) as? [String: String]) ?? [:]
    }

    var currentHost: String {
        let origin = Self.normalizeOrigin(baseURL)
        return (URL(string: origin)?.host ?? "127.0.0.1").lowercased()
    }

    var isLoopbackHost: Bool {
        let h = currentHost.trimmingCharacters(in: CharacterSet(charactersIn: "[]"))
        return h == "127.0.0.1" || h == "localhost" || h == "::1" || h == "0.0.0.0"
    }

    var selectedHostKind: OllamaHostKind {
        get {
            guard let raw = hostKindsMap[currentHost], let kind = OllamaHostKind(rawValue: raw) else {
                return .auto
            }
            return kind
        }
        set {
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
        if isLoopbackHost {
            #if os(macOS)
            return "本机 Mac"
            #else
            return "本机"
            #endif
        }
        switch selectedHostKind {
        case .mac:
            return "Mac 端"
        case .windows:
            return "Windows 端"
        case .remote:
            return "远程电脑"
        case .auto:
            let candidate = "\(currentHost) \(detectedHostname ?? "")".lowercased()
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
                return "Mac 端"
            }
            if candidate.contains("win")
                || candidate.contains("desktop-")
                || candidate.contains("laptop-")
                || candidate.contains("surface")
                || candidate.contains("-pc") {
                return "Windows 端"
            }
            return "局域网电脑"
        }
    }

    /// e.g. "本机 Mac Ollama" / "Mac 端 Ollama" / "Windows 端 Ollama" / "局域网电脑 Ollama"
    var displayTitle: String {
        "\(inferredPlatformLabel) Ollama"
    }

    /// Concise host tag for remote connections, e.g. "MacBook.local · 192.168.1.12" or "192.168.1.12"
    var remoteHostTag: String {
        guard !isLoopbackHost else { return currentHost }
        if let name = detectedHostname, !name.isEmpty, name.lowercased() != currentHost {
            return "\(name) · \(currentHost)"
        }
        return currentHost
    }

    var statusLineText: String {
        if checking {
            return isLoopbackHost ? "正在探测\(displayTitle)…" : "正在连接 \(displayTitle)（\(currentHost)）…"
        }
        if isAvailable {
            return isLoopbackHost
                ? "已自动连接\(displayTitle)（发现 \(models.count) 个模型）"
                : "已连接 \(displayTitle)（\(remoteHostTag) · \(models.count) 个模型）"
        }
        #if os(iOS)
        if isLoopbackHost {
            return "手机端请填写 Mac 或 Windows 局域网 IP 连接 Ollama"
        }
        #endif
        return isLoopbackHost
            ? "未检测到\(displayTitle)"
            : "未连接到 \(displayTitle)（\(currentHost)）"
    }

    var sectionHeaderTitle: String {
        isLoopbackHost
            ? "\(displayTitle)（控制台后台整理专用 · 绝不影响官网）"
            : "\(displayTitle) · \(currentHost)（后台整理专用 · 绝不影响官网）"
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
            let resolved = String(cString: nameBuf).trimmingCharacters(in: .whitespacesAndNewlines)
            return resolved.isEmpty ? nil : resolved
        }.value
        #else
        return nil
        #endif
    }

    var effectiveModel: String {
        if !selectedModel.isEmpty && (models.isEmpty || models.contains(selectedModel)) {
            return selectedModel
        }
        return Self.pickRecommendedModel(from: models) ?? selectedModel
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
        guard !list.isEmpty else { return nil }
        let generative = list.filter { !$0.lowercased().contains("embed") }
        let pool = generative.isEmpty ? list : generative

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

    // MARK: - Probe Local / LAN Daemon

    func probe() async {
        checking = true
        lastError = nil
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

        guard let url = URL(string: "\(origin)/api/tags") else {
            isAvailable = false
            models = []
            lastError = "Ollama 地址格式无效"
            return
        }

        var req = URLRequest(url: url)
        req.timeoutInterval = 3.0
        req.cachePolicy = .reloadIgnoringLocalCacheData

        do {
            let (data, response) = try await URLSession.shared.data(for: req)
            guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
                isAvailable = false
                models = []
                lastError = "无法连接到 \(displayTitle)（请确认目标电脑已启动 ollama serve 并开放 0.0.0.0:11434）"
                return
            }

            struct TagItem: Decodable {
                let name: String?
                let model: String?
            }
            struct TagsResp: Decodable {
                let models: [TagItem]?
            }

            let decoded = try JSONDecoder().decode(TagsResp.self, from: data)
            var seen = Set<String>()
            var names: [String] = []
            for item in decoded.models ?? [] {
                let raw = (item.name ?? item.model ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
                if !raw.isEmpty && !seen.contains(raw) {
                    seen.insert(raw)
                    names.append(raw)
                }
            }

            models = names
            isAvailable = !names.isEmpty
            if names.isEmpty {
                lastError = "\(displayTitle) 已运行，但尚未拉取任何模型（可先运行 ollama pull qwen2.5:7b）"
            } else if selectedModel.isEmpty || !names.contains(selectedModel) {
                selectedModel = Self.pickRecommendedModel(from: names) ?? names[0]
            }
        } catch {
            isAvailable = false
            models = []
            if isLoopbackHost {
                #if os(iOS)
                lastError = "iPhone/iPad 无法直连 127.0.0.1，请填写 Mac 或 Windows 局域网 IP（如 http://192.168.x.x:11434），并确认电脑端设置 OLLAMA_HOST=0.0.0.0"
                #else
                lastError = "未检测到本机 Mac Ollama（请启动 Ollama 应用或运行 ollama serve）"
                #endif
            } else {
                lastError = "无法连接到 \(displayTitle)（\(currentHost)），请确认同一局域网且电脑端已开启 OLLAMA_HOST=0.0.0.0"
            }
        }
    }

    // MARK: - Direct Local Chat Completion

    struct ChatMsg: Encodable {
        let role: String
        let content: String
    }

    func chatCompletion(messages: [ChatMsg], temperature: Double = 0.35, maxTokens: Int = 2000, timeout: TimeInterval = 55) async throws -> (reply: String, latencyMs: Int) {
        let model = effectiveModel
        guard !model.isEmpty else {
            throw BridgeAPIError.serverError("请先在设置中探测并选择一个 \(displayTitle) 模型")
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
        let (data, response) = try await URLSession.shared.data(for: req)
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
            timeout: 60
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
            throw BridgeAPIError.serverError("本机 Ollama 未返回标准 JSON 数组，可重试或换用 qwen2.5 模型。")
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
            timeout: 35
        )
        let jsonStr = Self.extractJsonBlock(result.reply, expectingArray: true)
        guard let data = jsonStr.data(using: .utf8),
              let alts = try? JSONDecoder().decode([String].self, from: data) else {
            throw BridgeAPIError.serverError("本机 Ollama 解析同义问法 JSON 失败")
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
            timeout: 45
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
            throw BridgeAPIError.serverError("本机 Ollama 精炼结果解析失败")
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
