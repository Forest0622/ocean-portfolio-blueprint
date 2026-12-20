# Deep Bridge 四端原生控制台 App 开发蓝图（Tauri v2 + Rust · Archived / Legacy）

> **维护状态：已冻结归档（Legacy Reference）**
> 自 2026-12 起，主力原生控制台已全面切换至 [`blueprints/apple-native/`](../apple-native/README.md)（Swift 6 + SwiftUI Multiplatform 原生苹果端）。本目录仅保留 Tauri v2 四端架构历史参考与基础安全加固模式，CI 发布工作流已改为仅 `workflow_dispatch` 手动触发。

本目录提炼了 **Deep Bridge** 跨端原生管理客户端（支持 **macOS / Windows / Android / iOS** 四端）的核心工程架构、原生桥接代码、Android 更新补丁与 4 平台 GitHub Actions 自动构建模板。完整设计上下文可对照查阅 [`docs/DEVELOPMENT.md` 第 12 章](../../docs/DEVELOPMENT.md#12-deep-bridge-跨端原生客户端apple-swiftui--tauri-v2与发布更新管线)。

---

## 1. 为什么给 Web 后台配套一个 Tauri v2 原生壳？

| 痛点 | 纯浏览器访问 `/admin` | Deep Bridge 原生客户端（Tauri v2） |
| :--- | :--- | :--- |
| **公网扫描与爆破暴露面** | `/admin` 登录页直接暴露在公网 | 配合服务端 `proxy.ts` Stealth 404 门禁，未授权浏览器一律返回 404；App 通过编译期内嵌的 `BRIDGE_APP_KEY` 自动鉴权进入 |
| **HTTPS 页面直连本机 Ollama** | 浏览器混合内容与 CORS 策略拦截 `http://127.0.0.1:11434` | Rust 侧 `proxy_ollama_request` 命令使用 `no_proxy()` 直连本机/局域网 Ollama，彻底穿透限制 |
| **多端系统集成体验** | 仅网页标签页，无系统托盘/角标/安全落盘 | 支持 macOS 多服务器启动台、系统托盘与 Dock 未读角标、原生文件下载与分享、移动端零橡皮筋锁定 |
| **私有仓无线更新** | 无 | 服务端预签名 S3 302 代理（零 PAT 泄露），覆盖 macOS/Win Minisign 验签自动重启、Android 原生 APK 覆盖安装与 iOS SideStore/AltStore 源 |

---

## 2. 本目录包含的核心参考文件

| 文件 | 工程职责与设计要点 |
| :--- | :--- |
| [`tauri.conf.template.json`](./tauri.conf.template.json) | Tauri v2 配置模板（开启 `withGlobalTauri`、`createUpdaterArtifacts`、`updater` 插件；域名与 Minisign 公钥已脱敏为占位符） |
| [`build.rs`](./build.rs) | 编译期双路径密钥注入脚本：优先读 `BRIDGE_APP_KEY` 环境变量，回退读取 `.bridge-app-key` 临时文件（解决 Xcode iOS 归档不透传环境变量的痛点）；CI 开启 `REQUIRE_BRIDGE_APP_KEY=1` 时缺密钥直接阻断构建 |
| [`patch-android-updater.mjs`](./patch-android-updater.mjs) | 在 `tauri android init` 后自动注入 `REQUEST_INSTALL_PACKAGES`、严格限定 `cacheDir/updates/` 的 `FileProvider`，并修补 Kotlin `MainActivity` 暴露含规范化路径穿越校验的 `__DEEP_BRIDGE_ANDROID__.installApk` 桥接 |
| [`bridge-native.ts`](./bridge-native.ts) | Web 前端原生能力桥接层：采用模块级 `cachedBridgeAppInfo` 快照供 React 19 `useSyncExternalStore` 订阅（防止无限重渲染崩溃），并封装「原生保存 → `navigator.share` → 浏览器 Blob」三档导出策略 |
| [`ollama-admin.ts`](./ollama-admin.ts) | 本机 Ollama 自动探测、模型优先级推荐与两级严格路由引擎（在原生 App 内自动切换 Rust 代理通道） |
| [`build-app-ci.template.yml`](./build-app-ci.template.yml) | GitHub Actions 4 平台并行构建工作流模板（macOS Apple Silicon DMG/Updater、Windows NSIS/MSI、Android SDK 35 + Keystore 签名校验、iOS `--no-sign` IPA 打包与聚合生成 `latest.json` + `altstore-source.json`） |

---

## 3. 关键安全边界设计（强烈建议复用）

1. **Rust 本机 Ollama 代理白名单**：
   - 仅允许目标主机为 `localhost` / `127.0.0.1` / `[::1]` / RFC1918 私网 / Tailscale CGNAT（`100.64.0.0/10`）/ `.local`，且请求路径仅限 `/api/*` 与 `/v1/*`，严禁成为开放 SSRF 代理。
2. **零残留更新清理（`run_cleanup`）**：
   - 对比 `app_data_dir/last_version.txt` 识别跨版本升级，每次启动与更新前自动清理 `cache/updates/` 与旧版临时安装缓存，防止长期使用堆积数百 MB 旧包。
3. **私有发包与公开蓝图分离原则**：
   - **切勿在公开（Public）GitHub 仓库的 Release 中发布内嵌了生产 `BRIDGE_APP_KEY` 的客户端安装包**；生产安装包应仅保留在私有仓库的 Releases 中，通过服务端携带 `GITHUB_TOKEN` 生成临时 S3 预签名重定向链接安全分发。
