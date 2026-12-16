# Deep Bridge · Apple Native 控制台蓝图（Swift 6 + SwiftUI Multiplatform）

本目录提炼了 **Deep Bridge Apple Native**（原生 iOS 26/27 & macOS 26/27 Multiplatform 控制台，零 WebView）的核心架构模块。完整上下文与全栈对接细节请参阅 [`docs/DEVELOPMENT.md` 12.5 节](../../docs/DEVELOPMENT.md#125-apple-native-原生-swiftui-客户端appsapple-native--ios-2627--macos-2627)。

---

## 1. 架构定位：为什么与 Tauri v2 双线并行？

| 维度 | Tauri v2 壳（`deep-bridge-app`） | Apple Native（Swift 6 + SwiftUI） |
| :--- | :--- | :--- |
| **覆盖平台** | macOS / Windows / Android / iOS 四端统一 | 专注 iOS 26/27 & macOS 26/27 极致原生体验 |
| **液态玻璃渲染** | Web CSS + WebGL2（`@ui-sdk/react`） | 苹果系统原生 `.glassEffect()` + `GlassEffectContainer` + 悬浮 `TabView` / 透明 `NavigationSplitView` |
| **数据可视化** | Web DOM 统计视图 | 苹果原生 **Swift Charts** 7 日 AI 对话与缓存省流柱状图 |
| **系统安全能力** | 编译期内嵌密钥 + Cookie | **Apple Keychain** 安全托管 `BRIDGE_APP_KEY` + **Face ID / Touch ID / Optic ID** 解锁与 Step-Up Reauth |
| **本机 AI 运维** | Rust `proxy_ollama_request` | 独立 `LocalOllamaStore`，与线上公开站云端 AI 配置物理隔离 |

---

## 2. 本目录包含的核心参考源码

| 文件 | 核心职责 |
| :--- | :--- |
| [`DeepOceanTheme.swift`](./DeepOceanTheme.swift) | 深海单色色板（`#041322` → `#09243F` → `#05182B`）、大气光场背景 `DeepOceanBackdrop`、Layer 1 静默内容卡与原生 `.glassEffect()` 封装 |
| [`KeychainStore.swift`](./KeychainStore.swift) | 基于 `Security.framework`（`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`）封装服务端地址、`BRIDGE_APP_KEY` 与生物识别开关持久化（域名与 Service ID 已替换为模板占位符） |
| [`BiometricLock.swift`](./BiometricLock.swift) | 零依赖 `LocalAuthentication` 封装，自动识别 Face ID / Touch ID / Optic ID 及系统密码回退，用于应用解锁与敏感写操作二次验证 |
| [`LocalOllamaClient.swift`](./LocalOllamaClient.swift) | `@MainActor @Observable` 本机/局域网 Ollama 独立客户端：支持服务探测、按优先级自动推荐开源模型、知识库 AI 离线构建与查重整理，绝不污染公开站云端配置 |

---

## 3. 接入你自己的后台 API 要点

1. **穿透 Stealth 404 门禁**：在 `URLSession` 请求头中统一附带从 `KeychainStore.bridgeAppKey` 读取的 `x-bridge-app-key`；
2. **428 Step-Up Reauth 拦截**：当敏感接口（改密、更新 AI API Key、清空回收站等）返回 HTTP `428`（`requireReauth: true`）时，唤起 `BiometricLock.authenticate()` + `/api/admin/auth/reauth` 验证后自动重放原请求；
3. **云端 AI 与本机 Ollama 彻底隔离**：云端配置页面仅管理 7 项官方云端预设、按服务商独立加密保存的 `providerKeys`、`/api/admin/ai` `action: "models"` 模型自动发现与「保存前测试通过」门禁；本地 Ollama 仅挂载在知识库 AI 工具面板中运行。
