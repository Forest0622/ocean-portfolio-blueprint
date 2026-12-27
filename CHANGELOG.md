# 版本演进日志（Changelog）

本日志基于仓库真实 `git log` 按时间倒序梳理核心工程里程碑（过滤零碎文案与格式修补）。各阶段架构细节请参阅 [docs/DEVELOPMENT.md](./docs/DEVELOPMENT.md)。

---

## [2026-12-21 ~ 2026-12-27] — 双通道 SMTP、AI 推理稳定性加固、Apple Native HIG 重构与全栈测试矩阵（Batch 1–4）

- **Apple Native SwiftUI 深度重构与零配置局域网发现**：
  - 将设置中心重构为 3 级 Apple System Settings 层级并全面打磨平静 Apple Native HIG 视觉（原生 Apple/Win11 图标、顶部单层 `.glassProminent` 保存按钮、悬浮 Liquid Glass 保存条、`⌘S` 与未保存拦截、全量删除确认与显式系统红）；
  - 新增**零配置局域网 Ollama 自动发现**（绕过系统代理的并行子网扫描器 + 一键设备卡片）与全局 Ollama-first 防呆和透明云端回退；
  - 新增 Apple Mail 风格站内直接回信 UI、仅锁屏触发的 Touch ID/Face ID 重锁及前台/切 Tab/60s 智能静默自动同步。
- **个人 SMTP + Resend 双通道邮件与 AI 推理加固**：
  - 集成 `nodemailer` 支持 Gmail/QQ/163 等个人邮箱 SMTP（带 `url-guard.ts` SSRF 防护与自动优先切换），无需独立域名即可在后台直接回信访客与接收系统告警；
  - 新增 `src/lib/server/llm-payload.ts`（思考模型 `max_tokens` 下限防截断、`thinking: { type: "disabled" }` 兼容回退、Serverless `Connection: close` 防断连重试与 QA 缓存截断/未闭合代码块拦截）与 `src/lib/ai-models.ts`（过滤音频/图像/视频/ASR/embedding 非对话模型并排序）；
  - 知识库扩充至 **55 条 / 12 类**，平衡零新主题 FAQ 直出精度阈值至 `0.76` 并补充口语关键词。
- **主站交互与内容打磨**：重构双胶囊长条形 `SlideCommit` 滑动提交栏与柔和阻尼错误 Toast（去除红光溢出），技术叙事围绕 **RDK X5 / STM32 / ESP32-S3**，并修复 React 19 `set-state-in-effect` Lint 错误。
- **全栈测试矩阵扩张（Batch 1–4）**：补齐高危安全 API、业务链路/定时任务、`readonly` RBAC 矩阵、官网动效守护（`ocean-motion-guard.spec.ts`）、后台管理（`admin-console.spec.ts`）及 Apple Native 契约单测，Vitest 扩充至 **20 套件 / 134 条用例**、Playwright 达 **3 套件 / 8 流程**、Swift `DeepBridgeTests` 达 **13 项测试（828 行）**，并修复周日备份定时用例边界抖动。

## [2026-12-20] — 全项目 0→1 深度审计与五阶段企业级加固（Phase 1–5）

- **Phase 1 · 安全与契约加固**：PostgreSQL 读取故障改为 Fail-Closed 抛出而非静默返回空值；新增出站 URL SSRF 防护与跨域名已存 API Key 防外泄校验；`/api/admin/device-pair` 改为 `POST` + HTTP `428` Step-Up；`/api/admin/web-access` 只读角色脱敏待领邀请码；`/api/github/readme` 校验隐藏与私有仓库；修复 `/api/admin/auth/password` 2FA 契约与设置只读口令时保留 Owner 会话，并补齐 Apple Native 2FA 与收件箱分页契约。
- **Phase 2 · 数据一致性与双端对齐**：备份恢复增加白名单清洗、版本留痕与缓存失效；定时任务 `organize-kb` 改为串行执行消除写竞争；移除 `SiteContentBridge` 重复拉取并修补消息冲突计数与 `listChatLogsSince` 盲区扫描；全面补齐 Web `/admin` 与 Apple Native `readonly` 角色写操作护栏、CMS `409` 版本冲突重同步、TOTP 二维码渲染与 iPhone 设置二级直达。
- **Phase 3 · 官网零降级体验与无障碍打磨**：在 100% 保留 0m 海面循环视频、桌面粒子循环、3D 环幕与液态玻璃呼吸动效前提下，新增首屏身份副标题与 1-Page CV 入口、隔离 A4 PDF 简历打印视图、修复移动端抽屉精简模式与 `inert` 焦点陷阱、全量替换文本 `drop-shadow` 为原生 `[text-shadow]`、补齐命令面板键盘导航与弹窗 ARIA 语义，并减少静止帧布局读取开销。
- **Phase 4 · 仓库瘦身与历史残留清理**：彻底移除已归档 Tauri 在 Web/API 侧的残留（删除 `/api/admin/app-update`、`AppUpdateCard`、`bridge-native.ts` 与根脚本 `bridge:dev`/`bridge:build`），清理死代码与无效 CSS 规则，统一日期/导出工具与双端 AI Token 成本口径（净减 1,747 行）。
- **Phase 5 · 企业级打磨与测试门禁**：生产 CSP 移除 `'unsafe-eval'`；`/api/health` 对外收敛为最小状态体，详细诊断仅对管理员开放；`/api/telemetry` 增加维度白名单校验；`src/proxy.ts` 改用轻量 `isWebGateEnabled()`；Apple Native 新增 macOS 菜单栏状态常驻（`MenuBarExtra`）、Dock/iOS 未读角标同步、备份 Dry-Run/恢复与分享导出、近 14 日访客盲区雷达及 iOS CI 编译门禁；新增安全与接口集成测试使 Vitest 达 13 套件 / 94 条用例（总覆盖率提升至 55.66%）。

## [2026-12-17] — Caelsen Portfolio & Deep Bridge · Batch 1–4

- **运行与观测** — Vercel 配置切到 `sin1`，规范 PostgreSQL TLS 参数，冷启动先检查表和列。修复预览页动态渲染，定时任务上报失败，Sentry 补充堆栈与版本。
- **访问控制** — 强制 CSP，限制浏览器错误上报来源、体积和频率。Apple Native 支持两分钟配对、独立设备吊销、后台超时重锁及加密离线快照。Tauri 完成安全补丁后冻结，发布工作流只允许手动触发。
- **访客体验** — 新增 OG、站点地图、简历打印、精简直达与项目列表。AI 对话支持 SSE、停止生成、刷新恢复及带入联系表单。保留媒体本地回退。
- **运维与数据** — 来信支持跨页搜索、起草和回信，知识库单条编辑校验版本，备份支持预检和二次验证恢复。新增匿名下潜统计、PostgreSQL 日志保留策略及迁移 `0002_golden_upgrade.sql`。
- **验证** — 新增 macOS `DeepBridgeTests` 与 CI，扩展 Vitest 覆盖范围及 Chromium E2E。生产依赖审计纳入 Web CI。

## [2026-12-16] — Apple Native SwiftUI 控制台、云端 AI 隔离重构与死代码清理

### 原生苹果端 SwiftUI 全功能控制台（`apps/apple-native/`）
- **Swift 6 Multiplatform 原生实现**：落地 iOS 26/27 & macOS 26/27 原生 SwiftUI 控制台（20 个 Swift 文件，~10.6K 行），启用苹果系统级 `.glassEffect()` / `GlassEffectContainer`、iPhone 悬浮液态玻璃底栏、macOS 透明侧栏、Apple Keychain 密钥托管、Face ID / Touch ID 解锁与 Swift Charts 7 日 AI 统计图表（`9b4fb42`、`24ed32d`）。
- **100% 功能对等与深度体验**：统一 iOS 深海表单卡片，完整对齐知识库规范分类排序、5 分钟最近编辑置顶、3-Tab AI 整理器与 Deep-Link 聚焦（`74402d8`）。

### 云端 AI 引擎隔离重构与代码仓大扫除
- **云端 AI 与本机 Ollama 彻底隔离**：统一 Web 与 Apple Native 为 7 项官方云端预设（OpenAI / Anthropic / Gemini / DeepSeek / MiniMax / 阿里云百炼 / 自定义），新增按服务商独立加密密钥（`providerKeysEncrypted`）、`/api/admin/ai` `action: "models"` 模型自动发现与「保存前测试通过」门禁（`c38adfa`、`5fc97ae`）。
- **清理 19 个无用历史文件（-6,435 行）**：彻底删除遗留 `src/config/site.ts`、5 个 Next.js 模板 SVG、`SlideCommit.css` 及 `src/components/liquid-glass/` 下 12 个未被引用的死组件（`966830c`）。

---

## [2026-12-13 ~ 2026-12-14] — Deep Bridge 液态玻璃 5-Tab 重塑与交互升级
- **WebGL2 Liquid Glass 光学组件体系**：引入 `@ui-sdk/core` / `@ui-sdk/react`，构建 `src/components/liquid-glass/` 折射组件库，并升级联系表单 `SlideCommit` 与后台关键交互控件（`87f4918`）。
- **5-Tab 深海单色后台重构**：采用 Deep-Ocean Apple Weather iOS 27 美学与 45° 镜面高光光学描边，落地 5-Tab 架构（`overview` / `messages` / `knowledge` / `content` / `settings`）、`SettingsHubTab` 设置中心、Clear/Tinted 实时通透度预览、统一单顶栏、克制胶囊 Toast、`AdminActionMenu` 深海下拉菜单与 4 平台自适应（`9cc5d37`、`1725c0e`、`7748ba6`、`f82e3b4`）。
- **AI `/` 斜杠技能菜单**：新增 `ChatSlashMenu.tsx` 与扩展 `chatCommands.ts`，支持键盘导航呼出 `/` 斜杠技能与自然语言指令，补充 10 条单元测试使 Vitest 总计达 59 条（`54259a4`）。
- **安全护盾与知识库排序加固**：强化 `/api/chat` 与 `/api/contact` 多通道反混淆拦截；新增知识库规范分类排序（`sortKnowledgeEntriesByCategory`）与后台 5 分钟最近编辑置顶（`74c513b`）。
- **CI 类型门禁修复**：将 `typecheck` 与 Web CI 调整为 `next typegen && tsc --noEmit`，解决干净 Runner 缺失 `LayoutProps` 类型问题（`dd9a477`）。

---

## [2026-12-07 ~ 2026-12-08] — 企业级可靠性（P0/P1/P2）、PostgreSQL 迁移与视觉精修

- **PostgreSQL 完整 Schema 与自动迁移**：补齐 7 表 Drizzle ORM Schema，支持首次配置 `DATABASE_URL` 时幂等迁移历史 Redis 数据（`eb98498`）。
- **P0/P1/P2 企业级控制台能力闭环**：
  - **P0 可靠性**：20 分钟健康巡检（适配 Vercel Hobby 抖动窗口）+ Resend 邮件通知、CMS 近 20 版历史与 15 分钟草稿预览、11 类审计一键撤销、30 天软删除回收站（`c0beb66`、`b7c86cd`、`fc3ad4a`）。
  - **P1 安全与效率**：RBAC、TOTP 2FA、12h/30d 分层会话、5 分钟 Step-Up `428` 二次验证、批量留言操作、UTF-8 BOM 安全 CSV 导出、后台 `⌘K` 面板与 URL Tab 同步（`1576579`）。
  - **P2 可观测与打磨**：7 日 AI 成本与省流报表、每周日自动脱敏全量备份、骨架屏与语义化色彩（`6aa4281`）。
- **主站体验与 Copilot 升级**：新增 0-Token Ocean Copilot 自然语言指令与快捷引导条（`67e7721`）；抽取 `oceanChapters.ts` 与 `ocean-tokens.css`，落地移动端 3D 卡片、HUD 空闲淡隐与焦点环（`2a5e086`、`6f1a62f`）；以零 B-frame 拼接彻底消除 `abyss-loop` 座头鲸循环 1.2s 尾部冻结帧（`194e9d2`）；新增移动端滑动水滴底栏原型（`791eb9e`）。

---

## [bridge-v0.2.0] — 2026-12-06 ~ 2026-12-07

- **Deep Bridge Tauri v2 四端原生客户端**：建立 `apps/deep-bridge/` 独立工程与 GitHub Actions 4 平台（macOS / Windows / Android / iOS）构建发布流水线，内置本机 Ollama 代理与 macOS 多服务器启动台（`90ea611`、`9398620`、`63cbd76`、`ad6eed7`）。
- **Stealth 404 隐身门禁与客户端专属安全流**：落地 `src/proxy.ts` 隐身门禁、浏览器设备授权管理、客户端专属忘记密码双通道重置、4 平台无线更新、私有 Release 预签名 S3 代理、AltStore Token 源与升级零残留清理（`bdb83ff`、`b73fc2d`、`d97890e`、`f8a0bcd`、`3824960`）。
- **稳定性修复**：缓存 `getBridgeAppInfo` 快照修复 React 19 `useSyncExternalStore` 跨端循环重渲染崩溃；移动端全面替换原生 `window.confirm` 为 `ConfirmDialog`（`5058fa1`、`f9af70c`）。

---

## [2026-12-04 ~ 2026-12-06] — Tier-0 安全护盾、本机 Ollama 与知识库自动整理

- **AI 知识库智能构建与自动整理器**：上线后台自由文本 AI 构建、热缓存异步同义词扩展、0-Token 本地查重预筛、近 3 份回滚快照与每日 03:00 增量调度整理（`80d9c02`、`61c368c`）。
- **本机 Ollama 严格双级路由**：实现后台本机 Ollama 自动探测、两级引擎/模型严格路由下拉与串行扫描进度计时（`685d595`、`f7a12c2`、`625e528`、`cf2bb14`）。
- **Tier-0 内容安全护盾**：上线多视图反混淆归一化、11 类分级拦截、高危冷却与后台自定义拦截词库（`dc887b9`、`88ce7ee`）。

---

## [2026-12-04] — 4K 双画幅海洋潜行引擎与 3-Tier AI 数字分身

- **4-World / 7-Segment 深潜视觉升级**：引入横竖双画幅 4K HEVC / 2K H.264 循环视频、双过渡跑道、移动端纯 GPU 水线与 24 关键帧抽帧；修复 Lenis 2000m 触底、移动端 3D 圆柱、iOS 文字重影与嵌套滚轮穿透（`d84d004`、`1a35e3b`、`26c92d6`、`5889783`、`f801150`）。
- **3-Tier 混合记忆 AI 分身**：建立本地知识库 + Redis Q&A 缓存 + 云端 LLM RAG 漏斗，补充多变体轮换、精确匹配特权、5 大防劫持护栏与单条回复来源脚注（`eb09757`、`06bb7df`、`c4020bd`、`8df5d9c`、`f9c62a1`）。

---

## [2026-12-02 ~ 2026-12-04] — 初始版本发布

- 基于 Next.js 16 (App Router) + React 19 + Tailwind CSS v4 初始化工程，上线沉浸式海洋个人工程站、3D 开源作品环幕、Web Audio 声景/同步歌词引擎、Deep Bridge 初始管理后台与实时双语 CMS（`67e315f`、`fd17ced`）。
