# 版本演进日志（Changelog）

本日志基于仓库真实 `git log` 按时间倒序梳理核心工程里程碑（过滤零碎文案与格式修补）。各阶段架构细节请参阅 [docs/DEVELOPMENT.md](./docs/DEVELOPMENT.md)。

---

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
