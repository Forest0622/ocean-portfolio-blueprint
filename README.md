# Caelsen — Ocean Portfolio & Deep Bridge Engineering Blueprint

> **全栈个人工程官网（Next.js 16 + React 19 + Tailwind CSS v4）+ AI 五级混合记忆漏斗 + Apple Native SwiftUI 主力原生控制台 & 已归档 Tauri v2 参考蓝图（Deep Bridge）** 的公开技术架构蓝图、提示词模板库、海洋样片示例与非涉密核心框架源码。

- **在线体验（生产站点）**：[https://caelsen.vercel.app/](https://caelsen.vercel.app/)
- **公开技术蓝图仓**：[https://github.com/Forest0622/ocean-portfolio-blueprint](https://github.com/Forest0622/ocean-portfolio-blueprint)
- **联系与交流**：[官网深海来信表单](https://caelsen.vercel.app/#contact) / [GitHub Issues](https://github.com/Forest0622/ocean-portfolio-blueprint/issues)

> **关于本仓库定位**：为兼顾开源技术分享与线上业务/个人隐私隔离，生产站点的私有业务代码、媒体母带与私人密钥托管于独立私有仓库；本公开仓库完整开放**全栈架构文档、设计系统、架构决策记录（ADR）、脱敏可复用的 AI 提示词模板、核心前后端算法框架以及 Deep Bridge 四端原生客户端开发蓝图**。

---

## 界面预览

| 海面首屏与双层水线折射（`0000M`） | 3D 曲面开源作品环幕（`0900M`） |
| :---: | :---: |
| ![海面首屏](./docs/assets/hero-surface.png) | ![3D 曲面开源作品环幕](./docs/assets/projects-carousel.png) |
| **AI 数字分身实验室与 `/` 斜杠技能（`1400M`）** | **深海终点站与液态玻璃滑动提交（`2000M`）** |
| ![AI 实验室与斜杠菜单](./docs/assets/reef-lab.png) | ![深海终点站与联系表单](./docs/assets/seabed-contact.png) |

---

## 核心技术亮点

1. **0m → 2000m 混合深潜渲染管线**：4-World / 7-Segment 双画幅 4K HEVC/H.264 循环视频 + 共享 Canvas WebP 序列帧无缝衔接（`0.0px` 交接），移动端自动 24 关键帧抽帧与离屏内存回收（`< 90 MB`），零 WebGL 依赖的 240Hz 弹簧物理 3D 圆柱作品环幕（`CircularCarousel`），以及 Web Audio 7 极点粉红噪声海浪合成与 LRC 二分同步歌词引擎。
2. **5-Tier AI 数字分身安全漏斗 + 0-Token 客户端指令**：客户端自然语言与 `/` 斜杠技能菜单实现零延迟控站；服务端由 Tier-0 多通道反混淆安全护盾 → Tier-1 本地 55 条知识库（IDF/BM25-lite、`0.76` 精度阈值与 5 大防劫持护栏）→ Tier-2 语义 Q&A 缓存（截断/未闭合代码块防污染 + 热缓存异步同义词扩写）→ Tier-3 云端 LLM + Top-4 RAG（`llm-payload.ts` 思考模型 Token 预算保护 + `Connection: close` 重试）→ Tier-4 本地规则兜底五级协同，全链路支持 HMAC 对话轮次防伪验签。
3. **Deep Bridge 5-Tab 液态玻璃后台与企业级安全**：基于精简后的 WebGL2 Liquid Glass（`@ui-sdk/react`）与 45° 镜面高光视觉，具备 7 项官方云端 AI 服务商预设（按服务商独立加密密钥 + `ai-models.ts` 对话模型过滤自动发现 + 保存前测试门禁，与本机 Ollama 彻底隔离）、个人邮箱 SMTP（`nodemailer`）+ Resend 双通道站内回信与告警、Next.js 16 `src/proxy.ts` Stealth 404 隐身门禁（轻量 `isWebGateEnabled()` + `POST /api/admin/device-pair`）、出站 URL SSRF / 跨域名密钥防外泄护栏（`url-guard.ts`）、生产环境 Fail-Closed 密钥与无 `'unsafe-eval'` CSP、RBAC、零依赖 RFC 6238 TOTP 2FA、5 分钟 Step-Up（HTTP `428`）二次验证、PostgreSQL（Drizzle ORM 9 表）+ Upstash Redis + 本地 JSON 三模持久化、30 天软删除回收站与 11 类审计一键还原。
4. **跨端原生控制台 App（Apple Native 主力 + Tauri v2 归档）**：
   - **Apple Native（Swift 6 + SwiftUI，唯一主力客户端，20 源文件 / ~17.4K 行）**：零 WebView 原生 iOS/macOS 控制台，采用 3 级 Apple System Settings 层级、零配置局域网 Ollama 自动发现（绕过代理子网扫描 + 一键设备卡片 + 全局 Ollama-first 透明回退）、Apple Mail 风格站内直回 UI、`.glassEffect()` / `.glassProminent` 原生液态玻璃保存栏、Keychain + AES-GCM 加密离线快照、两分钟一次性扫码配对（`DeepQRCodeGenerator`）、仅锁屏触发 Face ID/Touch ID 重锁、macOS `MenuBarExtra` 状态栏常驻与 Swift Charts；
   - **Tauri v2 + Rust（已冻结归档）**：保留历史四端参考蓝图（`blueprints/deep-bridge-app/`），涵盖 HTTPS 混合内容穿透代理、私有 Release 预签名 S3 无线更新、Android FileProvider APK 覆盖安装与升级零残留缓存清理。

---

## 仓库内容地图

### 1. 全栈架构与工程文档（[`docs/`](./docs)）
| 文档 | 核心内容 |
| :--- | :--- |
| [`docs/DEVELOPMENT.md`](./docs/DEVELOPMENT.md) | 15 章全栈深度技术文档（架构、28 个 API、DB 9 表、安全加固 Phase 1–5、AI 五级漏斗、Apple Native 与归档 Tauri v2） |
| [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) | 海洋语义 Token、字体层级、WebGL2 / iOS 27 Liquid Glass 45° 高光、Clear/Tinted 双态与响应式降级规范 |
| [`docs/DECISIONS.md`](./docs/DECISIONS.md) | 7 项关键架构决策记录（ADR：渲染管线、AI 漏斗、9 表三模存储、隐身门禁、CI/调度、Apple Native 独担主力、思考模型保护/SMTP/局域网 Ollama） |
| [`docs/CONTENT_GUIDE.md`](./docs/CONTENT_GUIDE.md) | 双语 CMS 与 AI 知识库 Schema 设计及日常内容维护 SOP |
| [`AGENTS.md`](./AGENTS.md) | 面向 AI 编程助手的协作规范模板 |
| [`CHANGELOG.md`](./CHANGELOG.md) | 工程架构演进里程碑日志 |

### 2. 公开 AI 提示词与 Agentic 工程模板（[`prompts/`](./prompts)）
| 文件 | 用途 |
| :--- | :--- |
| [`prompts/ai-twin-system-prompt.template.md`](./prompts/ai-twin-system-prompt.template.md) | 第三人称 AI 数字分身 System Prompt 模板（含防幻觉、隐私红线与反越狱护盾占位符） |
| [`prompts/kb-ai-workflows.prompts.md`](./prompts/kb-ai-workflows.prompts.md) | 知识库自由文本拆解、热缓存同义词扩写、AI 查重合并 3 套结构化 JSON 提示词 |
| [`prompts/agentic-dev-playbook.md`](./prompts/agentic-dev-playbook.md) | 个人全栈 + AI Agent 编排开发方法论与四重自动化质量门禁实践 |

### 3. 非涉密核心技术框架参考源码（[`blueprints/`](./blueprints)）
| 模块目录 | 包含的核心参考实现 |
| :--- | :--- |
| [`blueprints/frontend/`](./blueprints/frontend) | `oceanDive.ts`（深潜数学引擎）、`oceanChapters.ts`、`CircularCarousel.tsx/.css`（3D 圆柱环幕）、`ocean-tokens.css`、`sound.ts`（Web Audio 浪声）、`lrc.ts`、`chatCommands.ts`（0-Token `/` 指令引擎） |
| [`blueprints/backend/`](./blueprints/backend) | `knowledge.ts`（检索与防劫持）、`moderation.ts`（反混淆安全护盾）、`llm-payload.ts`（思考模型防截断 + Serverless 重试 + 缓存防污染）、`ai-models.ts`（对话模型过滤排序）、`url-guard.ts`（SSRF 与跨域名密钥护栏）、`crypto.ts`（生产 Fail-Closed）、`totp.ts`（RFC 6238 2FA）、`rate-limit.ts`、`db-schema.ts`（Drizzle 9 表 Schema）、`proxy.ts`（Stealth 404 门禁） |
| [`blueprints/deep-bridge-app/`](./blueprints/deep-bridge-app) | [`README.md`](./blueprints/deep-bridge-app/README.md)（已归档 Tauri v2 四端历史蓝图）、`tauri.conf.template.json`、`build.rs`、`patch-android-updater.mjs`、`bridge-native.ts`、`ollama-admin.ts`、`build-app-ci.template.yml` |
| [`blueprints/apple-native/`](./blueprints/apple-native) | [`README.md`](./blueprints/apple-native/README.md)（主力 Swift 6 + SwiftUI 原生 iOS/macOS 指南）、`DeepOceanTheme.swift`（HIG 视觉、保存栏与二维码生成）、`KeychainStore.swift`（含 AES-GCM 离线快照）、`BiometricLock.swift`、`LocalOllamaClient.swift`（零配置局域网子网扫描与自动识别） |

### 4. 海洋深度视觉样片与 FFmpeg 处理示例（[`examples/cinema-raw/`](./examples/cinema-raw)）
- 收录 7 段 `0000M → 2000M` 原始海洋深度循环与潜行样片（`a-surface.mp4` ~ `g-abyss-loop.mp4`）及 [`examples/cinema-raw/README.md`](./examples/cinema-raw/README.md) FFmpeg 切帧/双编码转码示例指南。

---

## 许可协议

- **蓝图参考源码、配置模板与提示词模板（`blueprints/`、`prompts/`）**：采用 **MIT License** 开源许可，欢迎学习、改造并集成到你自己的项目中。
- **品牌标识（Caelsen）与原创视觉截图（`docs/assets/`）**：保留所有权利（**All Rights Reserved**），未经授权请勿用于商业用途或冒用身份。
