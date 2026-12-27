# 架构决策记录（ADR）

本文档记录项目演进中最具代表性的 7 项技术选型与工程权衡，所有背景、方案对比与结论均基于仓库真实代码注释、[DEVELOPMENT.md](./DEVELOPMENT.md) 与 `git log` 核实整理；原始业务动机超出可验证记录的部分已显式标注 `[待人工补充背景]`。

---

## ADR-001：海洋深潜舞台采用「双画幅循环视频 + 共享 Canvas WebP 序列帧」混合管线

- **状态**：已采用（验证提交：`d84d004`、`1a35e3b`、`26c92d6`、`f801150`、`194e9d2`）
- **背景**：项目需要在桌面与移动端同步呈现 `0m → 2000m` 的 4 个连续海洋世界与 3 段潜行过渡，既要达到 4K 观感与滚动精准跟手，又不能在移动浏览器出现掉帧、白屏或内存闪退（早期业务视觉选型原始会议背景：`[待人工补充背景]`）。
- **方案对比**：
  1. **纯 WebGL / Three.js 实时流体渲染**：可编程性强，但在移动端实现写实阳光水线、鱼群与深海座头鲸的着色器开发与 GPU 功耗代价极高。
  2. **全程 `<video>` 滚动逐帧 `currentTime` seek**：实现简单，但在 iOS Safari 与移动端解码器下高频反向 seek 存在显著关键帧解码延迟与卡顿。
  3. **混合管线（最终选择）**：4 个静驻世界使用双编码循环视频（4K HEVC 优先、2K H.264 回退，`abyss-loop` 采用零 B-frame 无缝拼接消除 1.2s 尾部冻结帧），3 段潜行过渡使用单个共享 `<canvas>` 绘制双画幅 WebP 序列帧（桌面 72 帧 / 移动 48 帧）；移动端自动降采样为 24 关键帧、通过 `evictInterior()` 回收离屏跑道中间帧，并以纯 GPU `clip-path` 替代首屏 SVG 滤镜。
- **决策与代价**：
  - **收益**：实现视频与 Canvas `0.0px` 无跳变交接、移动端内存封顶 `< 90 MB`、静止零空转 rAF，并在低端机与 `prefers-reduced-motion` 下平滑降级。
  - **代价**：`public/cinema/` 交付资产体积约 89 MB（另含约 24 MB `raw/` 母带），需依赖长期不可变缓存头（`max-age=31536000`）并在未来大规模访问时迁移至外部 CDN（`NEXT_PUBLIC_MEDIA_BASE_URL`）。

---

## ADR-002：AI 数字分身采用「客户端 0-Token 指令 + 服务端 5-Tier 安全与混合记忆漏斗」

- **状态**：已采用（验证提交：`eb09757`、`06bb7df`、`f9c62a1`、`dc887b9`、`67e7721`、`54259a4`、`74c513b`）
- **背景**：公开个人官网的 AI 对话入口面临高频常规问答、恶意灌水/越狱注入、客户端伪造多轮 `history` 以及大模型 Token 成本叠加等风险；同时访客期望直接用自然语言或快捷指令操控网站潜行与音乐播放。
- **方案对比**：
  1. **全请求直连云端 LLM**：架构最简单，但日常寒暄与重复问题持续消耗 Token、首字延迟高，且无法在零成本下阻断恶意注入。
  2. **纯静态规则 FAQ 机器人**：0 成本但缺乏泛化追问与深度技术交流能力。
  3. **客户端 0-Token 指令 + 服务端 5-Tier 漏斗（最终选择）**：客户端优先解析中英文自然语言与 `/` 斜杠技能菜单（附 `length > 44` 长问题防误触护栏）；服务端依次经过 **Tier-0 多通道反混淆护盾** → **Tier-1 本地知识库（含 5 大防劫持护栏）** → **Tier-2 Q&A 模糊缓存（含热缓存 `after()` 异步同义词扩写）** → **Tier-3 云端 LLM + Top-4 RAG** → **Tier-4 本地规则兜底**，并引入 `signChatTurn`/`verifyChatTurn` HMAC 签名验证助手历史。
- **决策与代价**：
  - **收益**：控站指令、常见问答与安全拦截全部实现 0 Token 毫秒级响应，且阻断了未签名上下文伪造。
  - **代价**：检索阈值、防劫持规则与缓存防污染逻辑复杂度上升；为此项目在后台配套了匹配测试面板、每日增量 AI 知识库整理器与 3 份回滚快照以降低维护成本。

---

## ADR-003：持久化采用「PostgreSQL 优先 + Upstash Redis 限流/缓存 + 本地 JSON 降级」三模架构

- **状态**：已采用（验证提交：`c0beb66`、`eb98498`）
- **背景**：项目早期使用 KV/本地文件快速迭代，但在升级至企业级后台（留言 SQL 分页搜索、30 天软删除回收站、近 20 版 CMS 历史与审计回滚）后，纯 KV 难以满足复杂查询与事务一致性；同时本地开发仍需保持零外部数据库即可启动的低门槛。
- **方案对比**：
  1. **全量保留 Redis KV**：部署轻量，但列表分页、条件筛选与关联回滚实现脆弱且易产生并发覆盖。
  2. **强依赖 PostgreSQL（移除降级模式）**：代码路径最单一，但会显著抬高本地开发与预览环境配置门槛。
  3. **三模仓储抽象 + 幂等自动迁移（最终选择）**：生产环境优先使用 **PostgreSQL（Drizzle ORM 9 张强类型表，含 `0002_golden_upgrade.sql` 新增的 `message_replies` 与 `site_analytics_daily`）** 并由 `ensurePgSchema()` 首次启动自动建表，搭配 **Upstash Redis** 执行分布式固定槽位限流与高危冷却；首次配置 `DATABASE_URL` 时通过 `auto-migrate.ts` 幂等迁移既有 Redis 数据；本地无外部 DB 时降级为 `AsyncMutex` 原子写 JSON 文件。
- **决策与代价**：
  - **收益**：兼顾生产环境事务一致性、低延迟分布式限流与本地 30 秒开箱运行，历史数据无感升级。
  - **代价**：`src/lib/server/storage/` 需持续维护三种存储适配的一致性语义，且新增表结构须同时追加 `drizzle/*.sql` 迁移并同步 `ensurePgSchema()`（由 `tests/integration/storage-concurrency.test.ts` 兜底验证）。

---

## ADR-004：后台安全采用「`src/proxy.ts` Stealth 404 门禁 + Tauri v2 原生客户端 + 5 分钟 Step-Up 428」

- **状态**：已采用（验证提交：`90ea611`、`bdb83ff`、`f8a0bcd`、`3824960`、`1576579`）
- **背景**：个人站 `/admin` 面向公网暴露时容易成为弱口令爆破与路径扫描目标；同时在 HTTPS 线上后台直接调用本机 `http://127.0.0.1:11434` Ollama 会被浏览器混合内容策略拦截（采用 4 平台原生壳而非纯 PWA 的原始产品设想背景：`[待人工补充背景]`）。
- **方案对比**：
  1. **公开 `/admin` 登录页 + 普通密码/2FA**：改动最小，但仍暴露后台路由存在性，且无法解决浏览器访问本机 Ollama 的混合内容与 CORS 限制。
  2. **引入第三方 Zero Trust / VPN 网关**：安全性高，但增加外部基础设施依赖与移动端切换运维的摩擦。
  3. **应用层 Stealth 404 + Tauri v2 客户端 + 分层二次验证（最终选择）**：基于 Next.js 16 `src/proxy.ts` 对未授权 `/admin` 与 `/api/admin/*` 请求伪装返回 HTTP 404；通过 `apps/deep-bridge/` 四端原生客户端（内置 `BRIDGE_APP_KEY` 与 Rust `proxy_ollama_request` 本地代理）及一次性浏览器设备邀请构成受信入口；后台内再叠加 RBAC、RFC 6238 TOTP 2FA 与敏感变更 5 分钟 Step-Up `428` 拦截。
- **决策与代价**：
  - **收益**：零第三方网关费用即可隐藏后台攻击面、打通本机 Ollama 零云端成本推理，并支持私有 Release 预签名重定向无线更新。
  - **代价**：需维护四端 Tauri 构建流水线（`.github/workflows/build-deep-bridge-app.yml`）、Minisign 签名私钥与 iOS/Android 移动端打包补丁。

---

## ADR-005：采用 20 分钟巡检调度与 `next typegen && tsc --noEmit` 类型门禁

- **状态**：已采用（验证提交：`fc3ad4a`、`dd9a477`）
- **背景**：项目部署于 Vercel 并通过 GitHub Actions 执行自动化门禁，上线后暴露出两类平台特性约束：① Vercel Hobby 计划的定时任务存在最高 ±15 分钟的触发抖动窗口；② Next.js 16 的 `LayoutProps<"/">` 等路由生成类型存储在 `.next/types/`，在全新 CI Runner 上直接执行 `tsc --noEmit` 会因缺失生成文件而报错。
- **方案对比**：
  1. **保持高频 5 分钟定时巡检 / 维持裸 `tsc --noEmit`**：会导致 Hobby 计划调度告警频繁失真，并在干净 CI 环境下持续失败。
  2. **平台对齐适配（最终选择）**：将 `vercel.json` 中 `health-watch` 调整为 `*/20 * * * *`（20 分钟周期）并配合连续 2 次失败告警防抖；将 `package.json` 的 `typecheck` 脚本与 `.github/workflows/web-ci.yml` 统一改为 `next typegen && tsc --noEmit`。
- **决策与代价**：
  - **收益**：零付费升级即可在 Vercel Hobby 稳定运行 20 分钟级巡检与 09:00 日报，且本地与干净 CI 类型校验 100% 一致。
  - **代价**：极端异常场景下故障告警最迟延后至 2 个周期（约 40 分钟）触发；CI 类型检查会增加数秒 `next typegen` 前置耗时。

---

## ADR-006：Apple Native SwiftUI 升级为唯一主力原生端（Tauri v2 冻结归档），且云端 AI 与本机 Ollama 彻底隔离

- **状态**：已采用并演进（验证提交：`9b4fb42`、`c38adfa`、`5fc97ae`、`966830c`、`80d93c7`、`1c563c2`）
- **背景**：① 苹果生态（iOS/macOS 26/27）的系统级 `.glassEffect()`、Keychain、Face ID / Touch ID、Swift Charts 与 `MenuBarExtra` 体验远超 WebView 壳层，而同时维护 Tauri v2 四端壳与 Web 侧桥接带来较高冗余成本；② 早期后台把本地 Ollama 混在云端 AI 服务商列表里且全局共用单个 `apiKeyEncrypted`，切换服务商时存在误借旧 Key 或误把 `localhost:11434` 存成线上公开对话引擎的风险。
- **方案对比**：
  1. **只保留 Tauri WebView 壳 + 单一 AI Key 字段**：代码维护面最小，但苹果端无法获得系统级 Liquid Glass/生物识别体验，且多服务商切换极易引发线上对话故障。
  2. **原生 SwiftUI 独担主力 + 冻结归档 Tauri v2 + 云端/本机彻底隔离（最终选择）**：以 `apps/apple-native/`（Swift 6 Multiplatform）作为唯一主力原生端，彻底清理 Web/API 侧 Tauri 残留（删除 `/api/admin/app-update`、`AppUpdateCard`、`bridge-native.ts`），并将 `apps/deep-bridge/` 冻结为仅手动触发 `workflow_dispatch` 的历史归档；云端 AI 预设收敛为 7 项官方预设并在 `StoredAiConfig` 中以 `providerKeysEncrypted` 按服务商独立加密保存密钥，辅以 `/api/admin/ai` `action: "models"` 自动发现（`ai-models.ts` 过滤非对话模型）与保存前连通测试门禁；本机/局域网 Ollama 严格限定为后台知识库离线运维专用，绝不写入公开站云端配置。
- **决策与代价**：
  - **收益**：iOS/macOS 获得真系统级 Liquid Glass 与生物识别安全体验；Web/API 侧净减 1,700+ 行历史胶水代码；线上公开 AI 分身配置彻底杜绝串 Key 与误存失效模型。
  - **代价**：Windows / Android 端不再提供新功能原生安装包，需通过授权浏览器访问 Web `/admin`。

---

## ADR-007：思考模型 Token 预算保护、个人 SMTP 双通道发信与零配置局域网 Ollama 自动发现

- **状态**：已采用（验证提交：`f2fc3a7`、`e13203b`、`95d8d0d`、`c20f76b`、`314ef86`）
- **背景**：① 线上接入思考型大模型（DeepSeek Reasoner/Flash、Qwen3、Gemini 2.5/3 等）后，隐藏推理 Token 易耗尽 `max_tokens` 导致回答截断并污染 Tier-2 QA 缓存，同时 Vercel Serverless 复用长连接易遇上游对端静默断连；② 仅依赖 Resend 沙箱发信（`onboarding@resend.dev`）无法直接回复任意访客邮箱，强制要求购买并认证独立域名；③ 在 iPhone/iPad 上连接同一局域网 Mac/Windows 的 Ollama 时，手动输入局域网 IP 且排查系统代理非常繁琐。
- **方案对比**：
  1. **放任上游默认参数 / 强制 Resend 域名 / 手填局域网 IP**：实现简单，但生产对话偶发截断污染缓存、无独立域名无法站内回信、移动端本地 AI 接入摩擦极高。
  2. **三项工程化加固（最终选择）**：
     - 抽取 `src/lib/server/llm-payload.ts` 为思考模型强制应用最小 `max_tokens` 下限并优先发送 `thinking: { type: "disabled" }`（中转站返回 400/422 时自动剥离重试），上游请求显式加 `Connection: close` 并对瞬态断连/502–504 短退避重试，同时拦截截断/未闭合代码块进入 QA 缓存；
     - 引入 `nodemailer` 与个人邮箱 SMTP 支持（与 Resend 形成 `auto`/`smtp`/`resend` 双通道并接入 `url-guard.ts` SSRF 校验），在无独立域名场景下也能直接站内回信与发送告警；
     - 在 Apple Native `LocalOllamaClient.swift` 中内置绕过系统代理的并行子网扫描器与反向 DNS 平台识别，一键点击设备卡片即可连接，并实施全局 Ollama-first 防呆与透明云端回退。
- **决策与代价**：
  - **收益**：彻底消除思考模型截断污染与热容器断连报错；零域名成本实现站内直回；移动端 1 步直连局域网算力。
  - **代价**：新增 `nodemailer` 服务端依赖；局域网扫描仅在用户主动触发或同网段权限授予下生效，需妥善处理 iOS 本地网络权限与超时控制。
