# Deep Bridge · Apple Native 控制台蓝图（Swift 6 + SwiftUI Multiplatform）

本目录提炼了 **Deep Bridge Apple Native**（原生 iOS 26/27 & macOS 26/27 Multiplatform 控制台，零 WebView）的核心架构模块。完整上下文与全栈对接细节请参阅 [`docs/DEVELOPMENT.md` 12.5 节](../../docs/DEVELOPMENT.md#125-apple-native-原生-swiftui-客户端appsapple-native--ios-2627--macos-2627)。

---

## 1. 架构定位：唯一主力原生客户端（Tauri v2 已冻结归档）

自 2026-12 起，**Apple Native（Swift 6 + SwiftUI Multiplatform）** 已成为唯一主力原生控制台；历史 Tauri v2 方案（[`../deep-bridge-app/`](../deep-bridge-app/README.md)）仅保留安全基线与历史参考，不再新增功能或自动发版。

| 维度 | Tauri v2 历史壳（已归档） | Apple Native（唯一主力） |
| :--- | :--- | :--- |
| **覆盖平台** | macOS / Windows / Android / iOS 四端统一 | 专注 iOS 18+ & macOS 15+（26/27 SDK 启用原生玻璃） |
| **液态玻璃渲染** | Web CSS + WebGL2（`@ui-sdk/react`） | 苹果系统原生 `.glassEffect()` + `.glassProminent` 单层保存钮 + 悬浮 Liquid Glass 保存条 + 3 级 Apple System Settings 层级 + 悬浮 `TabView` / 透明 `NavigationSplitView` / macOS `MenuBarExtra` |
| **数据可视化与回信** | Web DOM 统计视图 | 苹果原生 **Swift Charts** 7 日 AI 对话与缓存省流柱状图 + Apple Mail 风格站内直接回信 UI |
| **系统安全能力** | 编译期内嵌密钥 + Cookie | **Apple Keychain** + 两分钟一次性扫码配对 + **AES-GCM 加密离线快照**（绑定服务器、退出即清）+ **仅锁屏触发 Face ID / Touch ID 重锁**与 Step-Up Reauth |
| **本机 AI 运维** | Rust `proxy_ollama_request` | 独立 `LocalOllamaStore`（**零配置局域网子网扫描** + 反向 DNS Mac/Windows 自动识别 + 全局 Ollama-first 透明回退），与线上公开站云端 AI 配置物理隔离 |

---

## 2. 本目录包含的核心参考源码

| 文件 | 核心职责 |
| :--- | :--- |
| [`DeepOceanTheme.swift`](./DeepOceanTheme.swift) | 深海单色色板（`#041322` → `#09243F` → `#05182B`）、大气光场背景 `DeepOceanBackdrop`、平静 Apple Native HIG 卡片、原生 `.glassEffect()` / `.glassProminent`、悬浮保存条、`DeepOceanSheetContainer` 与 `DeepQRCodeGenerator` |
| [`KeychainStore.swift`](./KeychainStore.swift) | 基于 `Security.framework`（`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`）托管服务端地址、配对令牌、`BRIDGE_APP_KEY` 与生物识别开关，并提供绑定 `serverBaseURL` 的 **AES-GCM 加密离线快照**（`completeFileProtection`，切换服务/退出登录即销毁） |
| [`BiometricLock.swift`](./BiometricLock.swift) | 零依赖 `LocalAuthentication` 封装，自动识别 Face ID / Touch ID / Optic ID 及系统密码回退，用于锁屏后重锁与敏感写操作二次验证 |
| [`LocalOllamaClient.swift`](./LocalOllamaClient.swift) | `@MainActor @Observable` 本机/局域网 Ollama 独立客户端：支持**绕过系统代理的并行子网扫描器**、反向 DNS 与 Mac/Windows/远程主机自动识别、模型推荐、知识库 AI 离线构建与全局 Ollama-first 透明回退 |

---

## 3. 接入你自己的后台 API 要点

1. **穿透 Stealth 404 门禁**：优先使用两分钟一次性扫码配对（`POST /api/admin/device-pair` + `x-bridge-device-token`）或 `x-bridge-app-key`；
2. **428 Step-Up Reauth 拦截**：当敏感接口（改密、更新 AI API Key、清空回收站、生成配对码、备份恢复等）返回 HTTP `428`（`requireReauth: true`）时，唤起 `BiometricLock.authenticate()` + `/api/admin/auth/reauth` 验证后自动重放原请求；
3. **云端 AI 与本机 Ollama 彻底隔离**：云端配置页面仅管理 7 项官方云端预设、多自定义 AI 配置档、按服务商独立加密保存的 `providerKeys`、`/api/admin/ai` `action: "models"` 模型自动发现与「保存前测试通过」门禁；本地/局域网 Ollama 仅挂载在知识库 AI 工具面板中运行。
4. **macOS CI 独立验证命令**：
   ```bash
   xcodebuild -project apps/apple-native/DeepBridge.xcodeproj -scheme DeepBridge \
     -destination 'platform=macOS' CODE_SIGNING_ALLOWED=NO BRIDGE_APP_KEY= build test
   ```
