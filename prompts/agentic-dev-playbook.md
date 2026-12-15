# Agentic Full-Stack 开发协作手册（Playbook）

本手册总结了单人开发者如何通过 **结构化约束 + 多阶段验证** 协同多个 AI Agent（代码生成、视觉打磨、安全审计、端到端测试）交付生产级全栈 Web 应用与 4 平台原生客户端。

---

## 1. 核心工程范式：Think · Orchestrate · Ship

1. **先定义边界，再让 AI 写代码（Plan-First）**：
   - 任何跨模块改造、数据库迁移、UI 体系重构或发布流水线变更，先要求 Agent 只读扫描并输出 5 要素方案（目标与边界 → 方案权衡 → 变更文件清单 → 风险前提 → 验证标准），确认后再执行。
2. **单一数据源（Single Source of Truth）**：
   - 根目录 `AGENTS.md` 控制在 150 行内，只写高密度命令、目录地图、红线与文档指针；
   - 深度架构放 `docs/DEVELOPMENT.md`，视觉 Token 放 `docs/DESIGN_SYSTEM.md`，历史取舍放 `docs/DECISIONS.md`——杜绝多份文档互相抄录导致失真。
3. **高审美范例锚定，拒绝抽象形容词**：
   - 相比告诉 AI“做一个好看的玻璃态后台”，直接给出精确的 CSS 变量、圆角阶梯、对比度下限（`>= 4.5:1`）、45° 定向镜面高光伪元素公式和平台降级断点（参见 [`docs/DESIGN_SYSTEM.md`](../docs/DESIGN_SYSTEM.md)）。
4. **让自动化质量门禁做最终裁判**：
   - 每次改动后统一跑 `npm run check:all`（`eslint` → `next typegen && tsc --noEmit` → `vitest run` → `next build`），避免 AI 在单点修复时引入隐性类型或并发回归。

---

## 2. 推荐的双仓库隔离策略（公开技术 + 私有业务）

对于既有个人线上站点、又有跨端私人管理客户端的项目，强烈推荐采用 **双仓库架构**：

- **私有业务仓（Private）**：保存完整业务页面、个人知识库/文案、多媒体母带、Vercel 生产连接，以及嵌入了专属通行密钥（`BRIDGE_APP_KEY`）的 Tauri 客户端 Release 构建。
- **公开蓝图仓（Public，如本仓库）**：提取不涉密的核心技术模块、脱敏提示词模板、架构文档、ADR 与干净无头浏览器截图对外分享，并用 GitHub 匿名邮箱（`*@users.noreply.github.com`）署名提交。

---

## 3. 公开发布前 5 步安全自检清单

1. **源码隐私扫描**：排查真实姓名、拼音缩写、私人邮箱/社交 ID、硬编码默认口令与真实线上域名。
2. **模板占位符核查**：确认客户端配置（`tauri.conf.template.json`）与 CI 模板中的 Minisign 公钥、签名证书与私有仓库 URL 已替换为占位符。
3. **隔离环境自动截图**：以空外部 DB/Redis 环境变量启动生产构建（`next start`，消除开发态角标），在无头无登录态浏览器下采集公开页面截图并逐张人工目检。
4. **Git 提交者身份核查**：全局或仓库配置 GitHub noreply 匿名邮箱，杜绝旧提交历史或旧 Actions 日志携带私人信息。
5. **自动化验证**：确保全部模板语法有效、Markdown 相对路径链接 `broken = 0`。
