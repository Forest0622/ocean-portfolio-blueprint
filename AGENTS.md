# AGENTS.md — AI 协同全栈开发规范模板

本文件是 **Caelsen Portfolio & Deep Bridge** 实战沉淀出的精简 AI 编程助手协作手册模板（严格控制在百行以内），适合作为 Next.js 16 + React 19 + SwiftUI（主力原生端）全栈项目的根目录 `AGENTS.md` 参考基线；历史 Tauri v2 方案已冻结归档。

## 1. 标准质量门禁命令（推荐接入 `package.json`）

| 用途 | 命令示例 | 核心要点 |
| :--- | :--- | :--- |
| 本地开发 | `npm run dev` | 隔离非默认端口（如 `10622`），无外部 DB 时自动降级本地 JSON 零配置启动 |
| 静态检查 | `npm run lint` | ESLint 9 Flat Config 检查 |
| 类型检查 | `npm run typecheck` | **Next.js 16 必须串联 `next typegen && tsc --noEmit`**，避免干净 CI 缺失 `LayoutProps` |
| 单元与集成测试 | `npm test` | Vitest（20 套件 / 134 条用例）覆盖鉴权、SSRF、LLM 负载保护、限流、检索、安全审核与并发存储 |
| 端到端冒烟测试 | `npm run test:e2e` | 构建后启动独立本地服务，Playwright 在 Chromium 验证 3 套件 / 8 条核心流程与动效守护 |
| 全量门禁 | `npm run check:all` | `lint && typecheck && test && build` 一键验收 |

## 2. 工程架构核心红线（可复用模式）

1. **Next.js 16 运行时契约**：
   - 使用 `src/proxy.ts`（替代旧版 `middleware.ts`）处理路由级隐身门禁；
   - 启用 `cacheComponents: true`（`"use cache"`）与 `serverExternalPackages: ["pg"]`。
2. **前后台样式作用域严格隔离**：
   - 管理后台的壳层样式（如 `.admin-app-shell`、`.admin-locked`、液态玻璃覆盖类）必须限定作用域，严禁污染公开主站布局与滚动帧率。
3. **跨端渲染与移动端性能边界**：
   - 主站正文/标题阴影禁用 CSS `drop-shadow(...)` 滤镜（iOS Safari 会触发文字光栅重影），统一改用原生 `[text-shadow:...]`；
   - 移动端（`< 768px` 或 `pointer: coarse`）禁用惯性滚动接管、降级全屏视频上的多通道 `backdrop-filter`，并对序列帧实施关键帧降采样与离屏内存回收；
   - 所有循环动画须响应 `@media (prefers-reduced-motion: reduce)`，页面静止时禁止空转 `requestAnimationFrame`。
4. **安全、鉴权与脱敏红线**：
   - 后台写接口强制 RBAC（`owner`/`readonly`）+ 敏感操作 5 分钟 Step-Up（HTTP `428`）二次验证 + 结构化审计日志；
   - 多轮 AI 聊天历史必须经由服务端 HMAC（`signChatTurn`/`verifyChatTurn`）验签，严禁信任客户端明文 `history`；
   - 公开仓库与技术文档严禁写入真实姓名、私人邮箱/社交 ID、字面默认口令或任何生产密钥（可接入 `check-blueprint-privacy.ts` 自动化校验）；
   - 服务端出站请求（AI 网关/Webhook）强制经过 `url-guard.ts`（SSRF 拦截 + 跨域名密钥防外泄），生产 CSP 禁止 `'unsafe-eval'`，密钥缺失时必须 Fail-Closed 阻断。

## 3. 文档按需读取指针（单一数据源原则）

| 任务场景 | 查阅文件 |
| :--- | :--- |
| 蓝图总览与模块地图 | [`README.md`](./README.md) |
| 全栈架构、28 个 API、DB 9 表、安全加固、AI 与原生客户端深度实现 | [`docs/DEVELOPMENT.md`](./docs/DEVELOPMENT.md) |
| 视觉 Token、液态玻璃层级与响应式断点 | [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) |
| 7 项核心架构选型权衡（ADR） | [`docs/DECISIONS.md`](./docs/DECISIONS.md) |
| CMS / 知识库 Schema 与内容维护 SOP | [`docs/CONTENT_GUIDE.md`](./docs/CONTENT_GUIDE.md) |
| 提示词工程模板与 AI 协同方法论 | [`prompts/`](./prompts) |
| 非涉密前后端、主力 Apple Native 与归档 Tauri 客户端参考源码 | [`blueprints/`](./blueprints) |
| 海洋深度原始样片与 FFmpeg 处理示例 | [`examples/cinema-raw/README.md`](./examples/cinema-raw/README.md) |
