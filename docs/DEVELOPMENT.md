# Caelsen Portfolio & Deep Bridge 全栈开发技术文档

> **文档定位**：本文档面向二次开发者、架构评审者与项目维护者，完整解析本项目的**企业级全栈架构、前端视觉与物理动效引擎、音视频与歌词同步管线、五级安全护盾与响应漏斗 AI 引擎、全栈 28 接口设计、Stealth 404 隐身门禁与 RBAC/TOTP 鉴权体系、PostgreSQL + Redis + 本地 JSON 三模持久化、Deep Bridge CMS 后台、Apple Native SwiftUI 主力原生客户端与归档 Tauri v2、可观测性巡检及自动化测试 CI/CD 规范**。
>
> **项目版本**：Web `0.1.0` ｜ Deep Bridge Apple Native (`Swift 6` / SwiftUI Multiplatform) & Tauri v2 `0.2.0` ｜ **技术底座**：Next.js `16.4.6` (App Router + Turbopack + Cache Components) · React `19.3.0` · TypeScript `5` · Tailwind CSS `4.3.3` · PostgreSQL + Drizzle ORM `0.45.4` · Vitest `3.2.7` · Playwright `1.65.2` · Swift 6 / Rust Tauri `2.5`

---

## 目录

1. [项目总览与设计哲学](#1-项目总览与设计哲学)
2. [技术栈与工程基础设施](#2-技术栈与工程基础设施)
3. [项目目录结构全景](#3-项目目录结构全景)
4. [系统架构与核心数据流](#4-系统架构与核心数据流)
5. [沉浸式海洋潜行视觉引擎深度剖析](#5-沉浸式海洋潜行视觉引擎深度剖析)
6. [核心交互组件与物理动效工程](#6-核心交互组件与物理动效工程)
7. [双引擎音频与高精度歌词同步系统](#7-双引擎音频与高精度歌词同步系统)
8. [AI 数字分身五级漏斗、安全审核、知识库与自动整理引擎](#8-ai-数字分身五级漏斗安全审核知识库与自动整理引擎)
9. [全栈后端 API 接口全景参考](#9-全栈后端-api-接口全景参考)
10. [安全体系、RBAC/TOTP 鉴权与三模持久化架构](#10-安全体系rbactotp-鉴权与三模持久化架构)
11. [Deep Bridge 后台管理系统 (`/admin`)](#11-deep-bridge-后台管理系统-admin)
12. [Deep Bridge 跨端原生客户端（Apple SwiftUI & Tauri v2）与发布更新管线](#12-deep-bridge-跨端原生客户端apple-swiftui--tauri-v2与发布更新管线)
13. [视觉设计系统、前端 Token 化与性能优化](#13-视觉设计系统前端-token-化与性能优化)
14. [可观测性、健康巡检、自动化测试与 CI/CD 质量门禁](#14-可观测性健康巡检自动化测试与-cicd-质量门禁)
15. [本地开发、环境配置、部署与扩展指南](#15-本地开发环境配置部署与扩展指南)

---

## 1. 项目总览与设计哲学

### 1.1 项目定位
本项目是 **Caelsen Portfolio** 个人工程官网与配套跨端全栈内容/运维控制台（**Deep Bridge**）。网站以「**从金色日落海面随滚动潜入 2000 米静谧深蓝**」为连续空间叙事，将个人工程简介、技术栈、实时同步的 GitHub 开源项目、带内容安全护盾的云端大模型 AI 数字分身、交互式极客终端、近况与业余爱好展示、带实时推送的联系系统、以及支持桌面与移动端的原生管理客户端融为一体。

### 1.2 4-World / 7-Segment 垂直海洋深度叙事映射（0000m → 2000m）

网站采用 **4 个真实海洋世界（4K HEVC / 2K H.264 双画幅循环视频 A/C/E/G）+ 3 段滚动擦洗电影过渡（横屏 72 帧 / 竖屏 48 帧序列 B/D/F）** 的 **7 段式 Diver-POV 连续潜行叙事**：

| 段序 / 章节 | 深度区间 / 锚点 | 海域阶段 (`activeStage`) | 对应组件 / 视觉载体 | 核心内容与交互 |
| :--- | :--- | :--- | :--- | :--- |
| **Segment A–B (01)** | `0000m → 0260m` (`#surface`, `310vh` / `240svh`) | 海面之上 → 破浪潜入 (`surface` → `plunge`) | `HeroSkySection.tsx` + `surface-loop` → `dive-frames` | 金色日落海面循环视频 → 固定破浪下潜（72/48 帧 Canvas）→ 水线光学折射双层文字裁剪、自动潜行巡航 |
| **Segment C (02)** | `0260m → 0550m` (`#story`) | 透光浅域 (`shallows`) | `ShallowStorySection.tsx` + `underwater-loop` | 个人简介、Apple 风格细线技术栈矩阵（语言 / AI Agent / 硬件硅片）、4 阶段 Idea → Silicon 工程轴 |
| **Segment D** | `0550m → 0856m` (`#transition-midwater`, `235vh` / `175svh`) | 光线渐隐过渡② (`descent`) | `OceanTransitionRunway.tsx` + `descent-frames` | 纯视觉沉浸潜行跑道：暖金褪为冷蓝光柱，右侧鱼群随洋流掠过，左侧浮现极轻叙事字幕 |
| **Segment E (03–04)** | `0856m → 1180m` (`#projects`) | 蔚蓝中层 (`midwater`) | `CoralProjectsSection.tsx` + `CircularCarousel.tsx` + `midwater-loop` | GitHub 实时同步、语言筛选、纯 CSS 3D 圆柱曲面环幕、SVG 工程原理图、Portal 实时 README 抽屉 |
| **Segment E (04)** | `1180m → 1450m` (`#lab`) | 蔚蓝中层 (`midwater`) | `ReefLabSection.tsx` + `midwater-loop` | 5-Tier 安全护盾与五级响应漏斗 AI 数字分身（Tier 0 反混淆审核 + 本地知识库 + Redis Q&A 缓存 + 云端 LLM RAG + 本地兜底）+ Ocean Shell 终端 |
| **Segment F** | `1450m → 1800m` (`#transition-abyss`, `245vh` / `180svh`) | 深海过渡③ (`abyss-dive`) | `OceanTransitionRunway.tsx` + `abyss-frames` | 最后一束光隐去、座头鲸（Humpback Whale）于右侧深蓝浮现的电影级过渡跑道 |
| **Segment G (05–06)** | `1800m → 2000m` (`#now` / `#contact`) | 深海之境 / 终点站 (`abyss`) | `SeabedSanctuarySection.tsx` + `SlideCommit.tsx` + `abyss-loop` | NOW 近期专注方向 + Off-Duty 业余兴趣展示（后台可控）+ 物理弹簧滑动留言表单 + NameDrop 风格数字名片 |

### 1.3 核心视觉与工程美学原则
- **阳光透彻的海洋玻璃态（Luminous Marine Glass）**：避免沉闷纯黑，使用 `rgba(4, 28, 48, ...)` 搭配冰蓝/暖金高光与 `backdrop-filter: blur(18-24px) saturate(135-155%)`。
- **事件驱动、零空转高频动画**：所有 60/120fps 驱动（3 段 72/48 帧共享 Canvas 擦洗、水线折射、过渡跑道字幕显隐、深度表盘数字与进度条、3D 环幕物理旋转、音乐播放进度时钟）均通过 `useRef` + 事件订阅（静止时零空转 rAF）直接操作 DOM / Canvas，严格隔离 React 状态树。
- **开箱即用与优雅降级（Graceful Degradation）**：
  - **AI 5-Tier 安全与混合记忆响应漏斗**：Tier 0 反混淆内容安全护盾（0 Token）→ Tier 1 本地 55 条知识库直出（`0.76` 精度阈值，0 Token）→ Tier 2 Redis 语义 Q&A 缓存（2-gram Dice+Overlap，含截断/未闭合代码块防污染与热点自动扩写，0 Token）→ Tier 3 云端大模型 + Top-4 RAG 注入（`llm-payload.ts` 思考模型 Token 保护与 `Connection: close` 重试）→ Tier 4 内置规则兜底引擎；
  - **视觉资源分阶段懒加载**：仅首屏破浪序列（`dive-frames`）在挂载时立即解码，中层鱼群（`descent-frames`）与深海鲸鱼（`abyss-frames`）在访客接近时按序提前预加载，兼顾首屏秒开与全程 0.0px 无缝衔接；
  - **三模存储自动降级**：**PostgreSQL (`DATABASE_URL`) → Upstash Redis → 本地 `.local-bridge-store.json`（互斥锁 + 临时文件原子写）**逐级无缝回退；
  - **企业级可靠性基线**：20 分钟级站点健康巡检与 09:00 每日简报、30 天软删除回收站、结构化审计日志与 11 类操作一键还原、每周日自动脱敏全量备份；
  - GitHub API 限流或断网时自动降级为内置仓库快照；无本地 `.lrc` 时自动解析 FLAC 内嵌标签并回退至 LRCLIB 联网对齐；
  - 系统开启 `prefers-reduced-motion: reduce` 时全面关闭剧烈位移动效与逐帧擦洗。

---

## 2. 技术栈与工程基础设施

### 2.1 核心依赖清单（基于 `package.json`）

| 类别 | 包名 | 版本 | 在项目中的实际职责 |
| :--- | :--- | :--- | :--- |
| **框架与运行时** | `next` | `^16.4.6` | App Router、Route Handlers、`src/proxy.ts` 隐身门禁、`"use cache"` 缓存组件、`after()` 后台任务、Turbopack |
| **数据库与 ORM** | `drizzle-orm` + `pg` + `drizzle-kit` | `^0.45.4` / `^8.23.1` / `^0.31.11` | PostgreSQL 9 表强类型 Schema、连接池、首次启动幂等建表与 Redis 自动迁移 |
| **双通道发信** | `nodemailer` + Resend REST | `^11.1.0` | 个人邮箱 SMTP（Gmail/QQ/163，附 SSRF 防护）+ Resend 双通道站内回信、OTP 与运维告警 |
| **定时调度** | `@vercel/schedules` | `^0.0.3` | 结合 `vercel.json` 驱动每日凌晨知识库整理/备份/清理，以及每 20 分钟健康巡检 |
| **UI 框架** | `react` / `react-dom` | `^19.3.0` | React 19 渲染引擎、`createPortal`、`useSyncExternalStore` 跨端快照订阅 |
| **语言** | `typescript` | `^5` | 严格模式（`strict: true`），全链路类型安全（含前后端共享契约） |
| **样式引擎** | `tailwindcss` + `@tailwindcss/turbopack` | `^4.3.3` | Tailwind CSS v4 原生 Turbopack Loader、`@theme inline` 与 `ocean-tokens.css` 语义变量 |
| **样式工具** | `clsx` + `tailwind-merge` | `^2.1.1` / `^3.7.3` | `src/lib/utils.ts` 中 `cn()` 类名智能合并 |
| **平滑滚动** | `lenis` | `^1.3.30` | 物理惯性阻尼滚动 + 电影级自动潜行巡航驱动 |
| **弹簧动效** | `motion` (`motion/react`) | `^14.14.0` | 物理弹簧动效、交互微反馈与平滑过渡 |
| **WebGL2 液态玻璃** | `@ui-sdk/core` + `@ui-sdk/react` | `0.1.0-beta.13` | 底层 WebGL2 光学折射引擎，驱动 `src/components/liquid-glass/` 与 `SlideCommit` / 后台液态玻璃控件 |
| **图标库** | `lucide-react` | `^1.86.0` | 全站及后台 UI 线性图标 |
| **测试与质量** | `vitest` + `@vitest/coverage-v8` + `@playwright/test` + `eslint` | `^3.2.7` / `^1.65.2` / `^9` | 134 条 Vitest 单测/集成测试（20 套件）、Playwright 3 套件 / 8 流程 E2E、ESLint 9 Flat Config |
| **原生客户端** | Swift 6 (`SwiftUI` / `Swift Charts` / `Keychain` / `LocalAuthentication` / `MenuBarExtra`) | Xcode 26/27 | `apps/apple-native/` 为唯一主力跨端 iOS/macOS 原生控制台；`apps/deep-bridge/`（Tauri v2）已冻结归档 |

> **工程质量脚本**：`package.json` 提供 `lint`、`typecheck`（`next typegen && tsc --noEmit`，确保干净 CI 环境下 `LayoutProps` 等生成类型可解析）、`test`、`test:coverage`、`test:e2e`、`check:all`（串联 `lint && typecheck && test && build`）及 `db:migrate-legacy`（手动执行 Redis → Postgres 迁移）。

### 2.2 Next.js 16 关键配置与全局安全头（`next.config.ts`）

```ts
const nextConfig: NextConfig = {
  cacheComponents: true,           // 启用 Next.js 16 Cache Components ("use cache" 指令)
  partialPrefetching: true,        // 启用部分预取优化页面切换与静态外壳加载
  serverExternalPackages: ["pg"],  // 避免原生 pg 模块被 Turbopack 打包报错
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",         // 全站 6 项企业级 HTTP 安全响应头
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy }, // 动态拼接 NEXT_PUBLIC_MEDIA_BASE_URL
        ],
      },
      {
        source: "/cinema/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};
```

> **开发端口约定**：`package.json` 中 `dev` 与 `start` 均显式绑定 `-p 10622`（`http://localhost:10622`），与常规 `3000` 端口隔离避免冲突。

### 2.3 TypeScript、视口与字体配置
- **路径别名**（`tsconfig.json`）：`@/*` → `./src/*`，`target: "ES2017"`，`moduleResolution: "bundler"`，`jsx: "react-jsx"`。
- **视口与安全区适配**（`src/app/layout.tsx`）：导出 `viewport: Viewport`，配置 `width: "device-width"`、`initialScale: 1`、`viewportFit: "cover"`、`themeColor: "#04253e"`，并将 `<html>` 的高度类改为 `min-h-full` 以确保移动端动态地址栏与 Lenis 滚动高度计算准确。
- **Google Fonts 优化**（`src/app/layout.tsx`）：通过 `next/font/google` 零 CLS 加载三套字体并注入 CSS 变量：
  - 正文无衬线：`Plus_Jakarta_Sans` (`--font-jakarta`)
  - 杂志展示衬线：`Playfair_Display` (`--font-playfair`，含斜体)
  - 工程等宽字体：`JetBrains_Mono` (`--font-jetbrains`)

### 2.4 Vercel Schedules 定时调度配置（`vercel.json`）

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "functions": {
    "src/app/api/schedules/organize-kb/route.ts": {
      "experimentalTriggers": [{ "type": "schedule/v1beta" }]
    },
    "src/app/api/schedules/health-watch/route.ts": {
      "experimentalTriggers": [{ "type": "schedule/v1beta" }]
    }
  },
  "schedules": {
    "kb-daily-organize": {
      "schedule": "0 3 * * *",
      "timezone": "Asia/Shanghai",
      "function": "api/schedules/organize-kb"
    },
    "health-watch": {
      "schedule": "*/20 * * * *",
      "timezone": "Asia/Shanghai",
      "function": "api/schedules/health-watch"
    }
  }
}
```

> **Vercel Hobby 调度兼容性**：`health-watch` 显式采用 `*/20 * * * *`（20 分钟周期）以兼容 Vercel Hobby 计划最高 ±15 分钟的定时抖动窗口。

---

## 3. 项目目录结构全景

```text
portfolio/
├── .github/workflows/
│   ├── web-ci.yml                     # 脱敏、依赖审计、Lint、类型、Vitest、构建与 Chromium E2E
│   ├── apple-native-ci.yml            # macOS 构建与 DeepBridgeTests
│   └── build-deep-bridge-app.yml      # Tauri 归档工作流，仅手动触发
├── apps/
│   ├── apple-native/                  # 唯一主力客户端（Swift 6 + SwiftUI Multiplatform）
│   │   ├── DeepBridge.xcodeproj/      # Xcode 多平台工程（iOS 26/27 & macOS 26/27）
│   │   ├── Sources/App/               # DeepBridgeApp、AppStore、RootShellView、AuthGateView、CommandPaletteSheet
│   │   ├── Sources/Core/              # BridgeAPIClient、KeychainStore、BiometricLock、LocalOllamaClient、DeepOceanTheme
│   │   ├── Sources/Models/            # AdminModels（全量 Codable 后端接口契约）
│   │   ├── Tests/DeepBridgeTests.swift # macOS 独立单元测试目标
│   │   └── Sources/Features/          # Overview/Messages/Knowledge/Content/Settings
│   └── deep-bridge/                   # Tauri v2 历史客户端（冻结归档）
│       ├── index.html & src/main.ts   # macOS 多服务器启动台 / Win·Android·iOS 直连健康检查引导页
│       ├── scripts/patch-android-updater.mjs # Android FileProvider + MainActivity 覆盖安装桥接补丁
│       └── src-tauri/
│           ├── tauri.conf.json        # 应用标识 dev.caelsen.deepbridge 与桌面 Updater 公钥配置
│           ├── build.rs               # 编译期注入 BRIDGE_APP_KEY（含 .bridge-app-key 文件回退）
│           ├── capabilities/          # Tauri v2 权限声明
│           └── src/lib.rs             # 13 个 Rust 原生命令、Ollama 代理、4 端更新与零残留清理
├── drizzle/
│   ├── 0000_init.sql                  # PostgreSQL 初始 DDL 迁移脚本
│   ├── 0001_p0_reliability.sql        # P0 可靠性增强 DDL（软删除列、版本表、索引）
│   └── 0002_golden_upgrade.sql        # 站内回信表（message_replies）与匿名日统计表（site_analytics_daily）
├── scripts/
│   ├── check-blueprint-privacy.ts     # 公开文档/蓝图/测试隐私与脱敏自动扫描
│   ├── upload-media-s3.ts             # R2 / S3 海洋媒体资产外置上传工具
│   └── migrate-to-postgres.ts         # 手动执行 Redis/本地 Store → PostgreSQL 迁移脚本
├── tests/
│   ├── unit/                          # 13 个单元测试套件（Crypto/TOTP、KB/审核、LLM 负载、Proxy 门禁、安全存储等）
│   ├── integration/                   # 7 个集成测试套件（Chat/Contact/Auth/RBAC/高危安全 API/业务与定时任务/并发分页）
│   └── e2e/                           # Playwright 3 套件 / 8 流程（smoke、admin-console、ocean-motion-guard）
├── docs/
│   └── DEVELOPMENT.md                 # 本文档：完整全栈开发技术文档
├── public/
│   ├── audio/
│   │   └── starboy.m4a                # 背景音乐主音轨 (~4.0 MB，已裁剪前 10s 前奏)
│   └── cinema/                        # 4K AI 超分双画幅/双编码海洋视觉素材 (~113 MB 总计，含 raw/)
│       ├── landscape/                 # 16:9 横屏世界媒体资产 (61 MB)
│       │   ├── surface-loop.hevc.mp4 / .mp4     # Segment A (0000m)：4K HEVC / 2K H.264 (6.0M / 6.0M)
│       │   ├── underwater-loop.hevc.mp4 / .mp4  # Segment C (0260m)：4K HEVC / 2K H.264 (7.0M / 7.0M)
│       │   ├── midwater-loop.hevc.mp4 / .mp4    # Segment E (0856m)：4K HEVC / 2K H.264 (6.0M / 6.0M)
│       │   ├── abyss-loop.hevc.mp4 / .mp4       # Segment G (2000m)：4K HEVC / 2K H.264 (3.0M / 3.0M)
│       │   ├── dive-frames/                     # Segment B：72 帧横屏 WebP (7.5 MB)
│       │   ├── descent-frames/                  # Segment D：72 帧横屏 WebP (5.8 MB)
│       │   └── abyss-frames/                    # Segment F：72 帧横屏 WebP (3.2 MB)
│       ├── portrait/                  # 9:16 竖屏移动世界媒体资产 (27 MB)
│       │   ├── surface-loop.hevc.mp4 / .mp4     # Segment A：HEVC / H.264 (2.0M / 3.0M)
│       │   ├── underwater-loop.hevc.mp4 / .mp4  # Segment C：HEVC / H.264 (3.0M / 4.0M)
│       │   ├── midwater-loop.hevc.mp4 / .mp4    # Segment E：HEVC / H.264 (2.0M / 4.0M)
│       │   ├── abyss-loop.hevc.mp4 / .mp4       # Segment G：HEVC / H.264 (2.0M / 2.0M)
│       │   ├── dive-frames/                     # Segment B：48 帧竖屏 WebP (2.0 MB)
│       │   ├── descent-frames/                  # Segment D：48 帧竖屏 WebP (1.7 MB)
│       │   └── abyss-frames/                    # Segment F：48 帧竖屏 WebP (1.1 MB)
│       ├── keyframes/                 # 双画幅 4 世界首帧 WebP 静态海报 (1.6 MB)
│       │   ├── landscape/             # 01-surface..04-abyss.webp (1.2 MB)
│       │   └── portrait/              # 01-surface..04-abyss.webp (444 KB)
│       └── raw/                       # 原始未切帧视频母带（24 MB，建议生产部署前排除）
├── src/
│   ├── data/
│   │   └── knowledge-base.json        # AI 数字分身默认知识库（55 条 / 12 类，含多变体回复）
│   ├── lib/
│   │   ├── site-content.ts            # 全站 CMS 数据模型、DEFAULT_SITE_CONTENT 与 deepMerge
│   │   ├── knowledge.ts               # 知识库检索、IDF/BM25-lite 评分、5 大防劫持护栏、规范分类排序与缓存匹配
│   │   ├── ai-models.ts               # 对话模型过滤（剔除音频/图像/视频/ASR/embedding）与主流模型排序
│   │   ├── chatCommands.ts            # 0-Token Ocean Copilot 自然语言指令与 / 斜杠命令解析引擎
│   │   ├── moderation.ts              # Tier-0 内容安全审核、多通道反混淆归一化与 11 类分级护盾
│   │   ├── kb-ai-prompts.ts           # AI 知识构建、同义词扩展与缓存精炼 Prompt 模板及 JSON 解析
│   │   ├── kb-organizer.ts            # 知识库整理器：FNV-1a 版本哈希、0-Token 本地查重预筛与合并状态机
│   │   ├── ai-cost.ts                 # AI Token 与 7 日花费/省流估算引擎（CJK/非 CJK 权重估算）
│   │   ├── oceanChapters.ts           # 全站 7 海洋章节单一元数据数据源（导航、标尺、命令面板共享）
│   │   ├── oceanDive.ts               # 4-World / 7-Segment 海洋潜行数学引擎与 14 点水线轨迹
│   │   ├── music.ts                   # BackgroundMusicEngine（自动播放、淡入淡出、12Hz 时钟）
│   │   ├── lrc.ts                     # LRC 歌词解析器（裁剪对齐、双语合并、二分查找）
│   │   ├── sound.ts                   # OceanSoundEngine（Web Audio 粉红噪声浪声 + UI 合成音效）
│   │   ├── utils.ts                   # cn() 样式合并工具
│   │   ├── client/                    # 仅浏览器客户端工具模块
│   │   │   ├── csv-export.ts          # UTF-8 BOM + RFC 4180 公式/换行安全 CSV 导出工具
│   │   │   ├── format-date.ts         # 统一日期格式化工具
│   │   │   └── web-export.ts          # 浏览器文件导出与系统分享工具
│   │   └── server/                    # 仅服务端运行模块 (Node.js runtime)
│   │       ├── db/                    # PostgreSQL + Drizzle ORM 基础设施
│   │       │   ├── schema.ts          # 9 张核心表，详见 10.5
│   │       │   ├── client.ts          # pg 连接池、ensurePgSchema() 幂等 DDL 与健康探测
│   │       │   └── auto-migrate.ts    # 首次启用 Postgres 时从 Redis 幂等自动迁移历史数据
│   │       ├── storage/               # 模块化仓储层（PostgreSQL / Redis / 本地 JSON 三模适配）
│   │       │   ├── types.ts           # 统一存储类型、STORAGE_KEYS 与 DEFAULT_SYSTEM_PROMPT
│   │       │   ├── kv-client.ts       # 三模 KV 读写、Redis Pipeline 与本地 AsyncMutex 原子写
│   │       │   ├── config-repo.ts     # CMS 覆盖/草稿/20 版历史、AI/Ops 配置读写
│   │       │   ├── messages-repo.ts   # 留言 Hash+ZSET 原子存储、分页检索、统计计数器
│   │       │   ├── replies-repo.ts    # 站内邮件回信历史存储（message_replies）
│   │       │   ├── analytics-repo.ts  # 匿名海洋下潜与访问维度日统计（site_analytics_daily）
│   │       │   ├── chat-repo.ts       # 对话日志 List 裁剪、Q&A 缓存匹配与统计累加
│   │       │   ├── kb-repo.ts         # 知识库 CRUD、整理器状态与近 3 份快照存储
│   │       │   ├── audit-repo.ts      # 审计日志追加、分页查询与单条读取
│   │       │   ├── retention.ts       # PostgreSQL 超过 180 天聊天/审计日志定期清理策略
│   │       │   └── trash-repo.ts      # 30 天软删除回收站（留言/KB/缓存统一恢复与彻底清理）
│   │       ├── storage.ts             # 仓储层统一聚合导出入口
│   │       ├── crypto.ts              # AES-256-GCM 密文盒、5 域 HMAC-SHA256 Token、生产 Fail-Closed
│   │       ├── url-guard.ts           # 出站 URL SSRF 拦截与跨域名已存 API Key 防外泄校验
│   │       ├── llm-payload.ts         # 思考模型 Token 保护、thinking 回退、Connection: close 重试与缓存防污染
│   │       ├── notifier.ts & resend-config.ts # 个人 SMTP（nodemailer）+ Resend 双通道邮件与 Webhook 通知
│   │       ├── totp.ts                # 零依赖 RFC 6238 TOTP 2FA（Base32/HMAC-SHA1/8 组恢复码）
│   │       ├── auth.ts                # RBAC 双角色、12h/30d 分层会话、5 分钟 Step-Up Reauth
│   │       ├── auth-store.ts          # 动态 scrypt 密码哈希、TOTP 密钥、sessionVersion、OTP 与恢复密钥
│   │       ├── client-ip.ts           # 生产可信平台头 IP 提取（防 x-forwarded-for 伪造）
│   │       ├── rate-limit.ts          # Redis 原子固定槽位限流 + 高危冷却（自动降级本地窗口）
│   │       ├── audit.ts & audit-revert.ts # 管理员审计记录与 11 类操作一键还原引擎
│   │       ├── web-access.ts          # Stealth 404 门禁校验、设备邀请兑换、App 签名令牌与 Feed 派生
│   │       ├── kb-ai.ts               # 云端大模型知识构建、缓存同义词扩展与整理分析服务
│   │       ├── kb-organizer-service.ts# 定时/手动云端整理调度、自动高置信吸收与快照保护
│   │       ├── logger.ts              # 结构化 JSON 日志（13 类敏感键递归脱敏 + traceId）
│   │       ├── error-reporter.ts      # 零依赖 Sentry Envelope 错误上报（3s 超时）
│   │       ├── health-service.ts      # 数据库/Redis/Auth/AI 全链路健康检查
│   │       ├── health-watch-service.ts# 20 分钟级巡检状态机（连续 2 次告警防抖 + 09:00 日报）
│   │       ├── backup-service.ts      # 每周日自动脱敏全量 JSON 备份 + Resend 附件投递
│   │       ├── notifier.ts & resend-config.ts # Webhook + Resend 邮件双通道统一通知编排
│   │       ├── site-data.ts           # "use cache" 缓存层与 revalidateTag 失效逻辑
│   │       └── webhook.ts             # 6 大通知平台（飞书/微信/Bark/Discord等）推送适配器
│   ├── proxy.ts                       # Next.js 16 路由代理：Stealth 404 网页隐身门禁与设备白名单校验
│   ├── app/
│   │   ├── layout.tsx                 # 根布局：字体注入、ocean-tokens.css、SiteProvider、SmoothScroll
│   │   ├── page.tsx                   # 首页 RSC：加载缓存载荷并渲染 PortfolioHomeShell
│   │   ├── preview/page.tsx           # 15 分钟签名草稿预览页（校验 preview token 并挂载 PreviewBanner）
│   │   ├── error.tsx / global-error.tsx / not-found.tsx # 海洋主题错误边界（自动上报 client-error）与 404
│   │   ├── icon.svg & apple-icon.png  # 主站与 AltStore 更新源应用图标
│   │   ├── globals.css                # Tailwind v4 主题、海洋玻璃态类、iOS 27 Liquid Glass 表面系统
│   │   ├── ocean-tokens.css           # 前端语义化设计 Token、.text-scrim、.ocean-chip、HUD 淡隐样式
│   │   ├── ocean-bubbles.css          # 底部悬浮黑胶水泡球与展开面板专属样式
│   │   ├── admin/
│   │   │   ├── layout.tsx             # 后台布局（robots: noindex, nofollow，独立图标）
│   │   │   ├── icon.svg               # 后台专属深海舰桥 SVG 图标
│   │   │   └── page.tsx               # 后台入口，挂载 AdminBridgeApp
│   │   └── api/                       # 29 个全栈 Route Handlers
│   │       ├── health/route.ts        # GET 全链路健康探针（200 healthy / 503 degraded）
│   │       ├── telemetry/route.ts     # POST 匿名聚合 / GET 管理员读取
│   │       ├── client-error/route.ts  # POST 前端错误边界异常上报（IP 限流 + Sentry 转发）
│   │       ├── site-content/route.ts  # GET 实时站点内容与运行态开关
│   │       ├── github/route.ts        # GET GitHub 仓库/语言/贡献热力图同步
│   │       ├── github/readme/route.ts # GET 指定仓库 Base64 README 解码
│   │       ├── chat/route.ts          # POST AI 数字分身 5-Tier 安全护盾与签名历史防伪漏斗
│   │       ├── contact/route.ts       # POST 访客留言内容安全过滤、落库 + 双通道实时推送
│   │       ├── lyrics/route.ts        # GET 歌词同步（本地 .lrc / FLAC 二进制解析 / LRCLIB）
│   │       ├── schedules/
│   │       │   ├── organize-kb/route.ts  # POST 每日 03:00 增量整理 + 30 天回收站清理 + 周日全量备份
│   │       │   └── health-watch/route.ts # POST 每 20 分钟站点健康巡检与每日 09:00 简报
│   │       └── admin/                 # 18 个后台管理接口（RBAC owner/readonly + Step-Up 428 保护）
│   │           ├── auth/route.ts         # GET/POST/DELETE 登录（含 TOTP 与 12h/30d 会话）、角色状态与登出
│   │           ├── auth/reauth/route.ts  # GET/POST 5 分钟 Step-Up 二次验证
│   │           ├── auth/password/route.ts# GET/PUT/POST 改密、TOTP 2FA 启停、只读密码、OTP/恢复密钥重置
│   │           ├── audit/route.ts        # GET 分页审计日志查询（含 reversible 标识）
│   │           ├── audit/revert/route.ts # POST 一键还原 11 类历史变更操作
│   │           ├── backup/route.ts       # GET 下载 / POST 预检与恢复
│   │           ├── content/route.ts      # PUT/DELETE CMS 文案发布与恢复默认
│   │           ├── content/versions/route.ts # GET/POST 近 20 版文案历史、草稿预览与版本回滚
│   │           ├── trash/route.ts        # GET/POST/DELETE 30 天软删除回收站查询、恢复与清除
│   │           ├── device-pair/route.ts  # GET 签发 / POST 兑换一次性配对码
│   │           ├── device-gate/route.ts  # GET App 启动探针、App Cookie 签发与浏览器设备兑换
│   │           ├── web-access/route.ts   # GET/PUT/POST/DELETE 网页隐身门禁与授权设备管理
│   │           ├── app-update/route.ts   # GET 4 平台更新清单、AltStore 源与私有 Release S3 代理
│   │           ├── bootstrap/route.ts    # GET 后台全量初始化聚合数据（含角色、回收站数、巡检与备份状态）
│   │           ├── ai/route.ts           # PUT/POST/DELETE AI 引擎配置、连通测试、AI 翻译、清日志
│   │           ├── knowledge/route.ts    # GET/PUT/PATCH/POST/DELETE 知识库、AI 构建/整理/快照与缓存运维
│   │           ├── messages/route.ts     # GET/PATCH/POST/DELETE 留言查询、单条/批量操作与软删除
│   │           └── ops/route.ts          # PUT/POST 运维开关、安全词库、邮件开关、密钥与双通道测试
│   └── components/
│       ├── providers/
│       │   ├── SiteProvider.tsx       # 全局 Context（双语、CMS、音频、滚动双通道、Toast）
│       │   ├── SiteContentBridge.tsx  # SSR 初始水合 + 客户端 no-store 热刷新桥接（支持预览禁用）
│       │   └── SmoothScroll.tsx       # Lenis / 移动端原生滚动、ResizeObserver 锚点测量、自动潜行
│       ├── layout/
│       │   └── CommandPalette.tsx     # ⌘K / Ctrl+K 全局快捷命令面板
│       ├── preview/
│       │   └── PreviewBanner.tsx      # /preview 顶部草稿预览提示条
│       ├── ocean/
│       │   ├── PortfolioHomeShell.tsx # 首页与草稿预览页共享海洋舞台壳层
│       │   ├── OceanWorldStage.tsx    # 固定全屏 4-Loop + 3-Sequence 共享 Canvas 海洋舞台
│       │   ├── OceanTransitionRunway.tsx # 0550m / 1450m 双过渡跑道（左对齐避让鱼群/鲸鱼）
│       │   ├── OceanHeader.tsx        # 顶部公告条 + 响应式透明/潜入玻璃导航栏
│       │   ├── OceanHud.tsx           # 左下黑胶水泡播放器/歌词面板 + 右下潜入/返面按钮（空闲淡隐）
│       │   ├── OceanDepthGauge.tsx    # 右侧 0000m-2000m 精密深度标尺与章节圆点导航
│       │   ├── HeroSkySection.tsx     # 首屏双层光学折射排版与移动端 GPU clip-path 快路径
│       │   ├── ShallowStorySection.tsx# 0260m-0550m 关于我、技术栈矩阵与 4 阶段工程流
│       │   ├── CoralProjectsSection.tsx# 0856m-1180m GitHub 同步与 3D 环幕容器
│       │   ├── projects/              # 作品展示模块化子组件（CurvedRepoCards / RepoSchematicSvg / CleanMarkdownViewer / ProjectReadmeDrawer）
│       │   ├── ReefLabSection.tsx     # 1180m-1450m AI 对话窗口（含 0-Token 指令/斜杠菜单/签名历史）与极客终端
│       │   ├── ChatSlashMenu.tsx      # AI 对话框 `/` 斜杠技能与快捷指令浮层菜单
│       │   └── SeabedSanctuarySection.tsx # 1800m-2000m NOW/Off-Duty/联系表单/数字名片
│       ├── liquid-glass/              # WebGL2 液态玻璃核心折射引擎与活跃组件集（已清理 12 个未使用死组件）
│       ├── ui/
│       │   ├── BrandIcons.tsx         # GitHub / Bilibili / WeChat / Steam 定制 SVG 图标
│       │   ├── CircularCarousel.tsx/.css # 独立物理引擎 3D 圆柱环幕与数字滚轮组件
│       │   └── SlideCommit.tsx        # 基于 WebGL2 GlassSlideToConfirm 封装的液态玻璃滑动确认控件
│       └── admin/
│           ├── types.ts               # 后台类型定义（5-Tab AdminTab）、7 个官方云端 AI 服务商预设、6 个 Webhook 预设
│           ├── AdminBridgeApp.tsx     # 后台主框架（AppearanceProvider、ReauthProvider、统一顶栏、5 Tab、胶囊 Toast）
│           ├── AdminAppearanceContext.tsx # Clear/Tinted 液态玻璃模式与 0-100 折射强度持久化上下文
│           ├── MobileLiquidDock.tsx   # iOS 26/27 滑动水滴液态玻璃 5-Tab 移动底栏
│           ├── AdminActionMenu.tsx    # 深海单色液态玻璃下拉操作菜单（统一替代多 Tab 下拉弹层）
│           ├── AdminCommandPalette.tsx# 后台 ⌘K 命令面板（Tab 跳转、搜索留言/KB、刷新与直达审计）
│           ├── AdminSkeleton.tsx      # 后台骨架屏与加载失败重试卡片
│           ├── ReauthModal.tsx        # 428 Step-Up 二次验证拦截 Provider 与弹窗
│           ├── TrashModal.tsx         # 30 天软删除回收站弹窗（支持恢复与彻底清除）
│           ├── AuditLogCard.tsx       # 审计日志分页查看、CSV 导出与一键撤销还原卡片
│           ├── AdminLoginGate.tsx     # 深海舰桥登录门禁（含 TOTP 输入、记住设备与忘记密码重置）
│           ├── OverviewTab.tsx        # 01 舰桥总览（KPI、7 日 AI 成本/省流报表、巡检与备份状态）
│           ├── MessagesTab.tsx        # 02 深海来信收件箱（批量操作/CSV导出）+ AI 审计日志
│           ├── KnowledgeTab.tsx + knowledge/ # 03 知识库 CRUD（规范分类排序 + 5 分钟最近编辑置顶）与 AI 整理/缓存面板
│           ├── ContentCmsTab.tsx + cms/      # 04 分区双语 CMS、草稿预览与近 20 版回滚
│           ├── SettingsHubTab.tsx     # 05 设置中心（聚合外观、AI 引擎、运维推送、审计备份、安全与更新）
│           ├── AppearancePanel.tsx    # Clear/Tinted 模式切换与 0-100 液态玻璃通透度实时滑块面板
│           ├── AiEngineTab.tsx        # AI 模型热切换、KB/缓存/热扩写开关、阈值与连通测试（挂载于设置中心）
│           ├── OpsTab.tsx             # 审核词库、双通道通知、审计卡片与备份下载（挂载于设置中心）
│           ├── ConfirmDialog.tsx      # 深海玻璃风格应用内确认弹窗
│           ├── WebAccessCard.tsx      # 网页隐身门禁开关与一次性浏览器设备授权链接管理
│           └── PasswordSecurityCard.tsx # 改密、TOTP 2FA 绑定、只读密码与个人 SMTP/Resend 找回通道配置
├── next.config.ts                     # Next.js 16 Cache Components、pg 外部包与 6 项安全响应头
├── vercel.json                        # Vercel Schedules 双定时任务（organize-kb + health-watch）
├── tsconfig.json                      # TypeScript 编译选项
├── eslint.config.mjs                  # ESLint 9 Flat Config
├── .env.example                       # 环境变量模板
└── package.json                       # 依赖与脚本（端口 10622）
```

---

## 4. 系统架构与核心数据流

### 4.1 整体全栈架构图

```mermaid
flowchart TB
    subgraph Client["多端客户端层"]
        Home["浏览器首页 / & 预览 /preview\n(PortfolioHomeShell + ocean-tokens.css)"]
        AdminWeb["受授权浏览器 /admin\n(RBAC + TOTP + Step-Up Reauth + ⌘K)"]
        NativeApp["Deep Bridge 4-Platform App (Tauri v2 · macOS/Win/Android/iOS)\nBRIDGE_APP_KEY + Rust Ollama Proxy + 4 端自更新"]
    end

    subgraph NextServer["Next.js 16 App Router Server (Node.js Runtime)"]
        Proxy["src/proxy.ts\nStealth 404 隐身门禁 + 设备/App 令牌核验"]
        RSC["HomePage RSC & /preview\ngetCachedPublicSitePayload() ('use cache')"]
        PublicAPI["公开 & 调度 API (10)\nsite-content · github · chat · contact · lyrics · health · client-error\nschedules/{organize-kb,health-watch}"]
        Moderation["Tier-0 安全护盾、签名历史校验 & 知识引擎\nmoderation.ts · knowledge.ts · kb-organizer · ai-cost"]
        AdminAPI["受保护 Admin API (17)\nauth/{reauth,password} · audit/{revert} · content/versions · trash · backup\nbootstrap · content · ai · knowledge · messages · ops · device-gate · web-access · app-update"]
        Security["企业级安全层\ncrypto.ts (5 域 HMAC + AES-GCM) · totp.ts (RFC 6238)\nauth.ts (RBAC + Step-Up 428) · rate-limit.ts · client-ip.ts"]
        Storage["三模仓储层 storage/ (8 Repos)"]
        Proxy --> AdminAPI
        RSC --> Storage
        PublicAPI --> Moderation --> Storage
        AdminAPI --> Security --> Storage
    end

    subgraph External["外部服务与三模持久化基础设施"]
        PG[("PostgreSQL (主库)\nDrizzle ORM · 9 张核心表\n探测后按需执行 DDL + 幂等迁移")]
        Redis[("Upstash Redis (缓存/次级存储)\n分布式限流 + 原子数据结构")]
        LocalFile[".local-bridge-store.json\n(AsyncMutex + 临时文件原子写)"]
        GitHub["GitHub REST/GraphQL & Release S3 代理"]
        LLM["OpenAI 兼容云端大模型 + 本机 Ollama"]
        Notify["Webhook 6 通道 + Resend 邮件 + Sentry Envelope"]
    end

    Home -- "SSR 首屏 + /api/site-content" --> RSC
    Home -- "fetch / 错误上报" --> PublicAPI
    AdminWeb -- "设备通行证 + 会话/Reauth Cookie" --> Proxy
    NativeApp -- "App Key / Cookie" --> Proxy
    NativeApp -- "Rust 代理直连" --> LLM
    Storage -- "1. 优先" --> PG
    Storage -- "2. 次级 / 限流" --> Redis
    Storage -- "3. 本地降级" --> LocalFile
    PublicAPI --> GitHub
    PublicAPI -- "Tier 3 RAG / 整理" --> LLM
    AdminAPI -- "Release 预签名重定向" --> GitHub
    PublicAPI --> Notify
    AdminAPI --> Notify
    AdminAPI -- "invalidateSiteContentCache()" --> RSC
```

### 4.2 双阶段 CMS 水合与热更新闭环
1. **首屏秒开（SSR + Cache Components）**：`src/app/page.tsx` 调用 `getCachedPublicSitePayload()`，该函数使用 Next.js 16 的 `"use cache"` 指令，并绑定 `cacheTag("caelsen-site-content")` 与 `cacheLife("hours")`，极大降低首屏 TTFB。
2. **客户端热同步（`SiteContentBridge`）**：页面挂载后，先将 SSR 传入的 `initialPayload` 注入 `SiteProvider`；随后静默向 `/api/site-content`（`cache: "no-store"`）发起一次校验请求，确保管理员在 `/admin` 修改文案或开关后，访客无需硬刷新即可获取最新内容。
3. **后台写入即刻失效**：`/api/admin/content`、`/api/admin/ai`、`/api/admin/ops` 在保存数据后均会调用 `invalidateSiteContentCache()`，执行 `revalidateTag(SITE_CONTENT_CACHE_TAG, { expire: 0 })` 与 `revalidatePath("/")`，即时刷新服务端缓存。

### 4.3 `SiteProvider` 的事件驱动 Ref / 粗粒度 State 双通道设计
在 60/120fps 滚动场景下，若每次 `scroll` 都触发 React `setState`，会导致整棵组件树卡顿掉帧。本项目在 `SiteProvider.tsx` 中实现了**零重渲染事件驱动双通道**：
- **高频 Ref + 事件订阅通道（零重渲染、静止零空转）**：`scrollMetricsRef.current` 每次滚动由 `SmoothScroll` 写入完整的 `LiveScrollMetrics`，并同步通知通过 `subscribeScrollMetrics()` 注册的监听者；`OceanWorldStage`、`HeroSkySection`、`OceanTransitionRunway`、`OceanDepthGauge` 与 `OceanHud`（深度读数/海域文字）仅在收到滚动事件时直接更新 DOM 或 Canvas，页面静止时不运行任何空转 `requestAnimationFrame`。
- **粗粒度布尔 State 通道**：`SiteProvider` 仅维护两个低频翻转的布尔状态——`isAtSurface`（`diveProgress < 0.09`）与 `isSubmerged`——仅在跨越阈值时触发 UI 壳层（`OceanHeader`、`OceanHud`）的样式切换。
- **后台路由隔离**：当 `pathname.startsWith("/admin")` 时，`SiteProvider` 与 `SmoothScroll` 自动暂停背景音乐、卸载 Lenis 平滑滚动、禁用全局 `⌘K` 快捷键，保证后台原生滚动与表单输入不受干扰。

---

## 5. 沉浸式海洋潜行视觉引擎深度剖析

### 5.1 4-World / 7-Segment 双画幅海洋潜行数学模型（`src/lib/oceanDive.ts`）

#### 核心类型、双画幅常量与外部 CDN 支持
- **序列、画幅与阶段枚举**：
  - `DiveSequenceId = "dive" | "descent" | "abyss"`
  - `OceanMediaVariant = "landscape" | "portrait"`（当视口宽高比 `< PORTRAIT_ASPECT_THRESHOLD = 0.87` 时自动切换 `portrait`，否则为 `landscape`）
  - `OceanLoopStageId = "surface" | "underwater" | "midwater" | "abyss"`
  - `OceanStageId = "surface" | "plunge" | "shallows" | "descent" | "midwater" | "abyss-dive" | "abyss"`
- **双画幅帧数配置**：
  - 横屏（16:9）：`LANDSCAPE_FRAME_COUNT = 72` 帧；
  - 竖屏（9:16）：`PORTRAIT_FRAME_COUNT = 48` 帧；
  - 由 `getSequenceFrameCount(variant)` 与 `getSequenceFrameUrl(seq, index, variant)` 统一映射。
- **可选外部媒体 CDN 前缀（`NEXT_PUBLIC_MEDIA_BASE_URL`）**：`withMediaBase()` 自动为 `getLoopVideoSources()`（返回 `{ hevc, h264 }`）、`getKeyframePosterUrl()` 与 `getSequenceFrameUrl()` 拼接外部对象存储/CDN 域名，空值时直接从本地 `/cinema/...` 提供服务。
- **标定焦距点与跨比例主体居中（`STAGE_FOCAL_POINTS` & `getSequenceFocalPoint`）**：
  - 为保障中层鱼群（原片偏右 `x = 69..99%`）与深海座头鲸（`x = 59.5..100%`）在平板、4:3、16:9 与 21:9 屏幕中均不被裁掉，标定了 4 个阶段的 `object-position` 焦距点：`surface: (0.56, 0.50)`、`shallows: (0.68, 0.48)`、`midwater: (0.88, 0.50)`、`abyss: (0.81, 0.48)`，过渡序列区间使用 `smoothstep(0.08, 0.92, seqT)` 平滑插值焦距点。
- **桌面端 vs 移动端跑道高度（`< 768px` 或 `pointer: coarse` 触控设备启用紧凑跑道）**：
  - 破浪跑道（`#surface`）：桌面 `DIVE_RUNWAY_VH = 310`（`210vh` 滚动行程），移动端 `MOBILE_DIVE_RUNWAY_VH = 240`（`140svh` 行程，`getDiveScrollVh(viewportWidth)`）；
  - 中层过渡跑道（`#transition-midwater`）：桌面 `MIDWATER_RUNWAY_VH = 235`（`135vh` 行程），移动端 `MOBILE_MIDWATER_RUNWAY_VH = 175`（`75svh`）；
  - 深海过渡跑道（`#transition-abyss`）：桌面 `ABYSS_RUNWAY_VH = 245`（`145vh` 行程），移动端 `MOBILE_ABYSS_RUNWAY_VH = 180`（`80svh`）；
- `isMobilePerfMode()`：统一检测移动端与触控屏性能快路径，联动 `OceanWorldStage`、`HeroSkySection` 与 `SmoothScroll`。
- `MAX_DEPTH_METERS = 2000`（全页最大水深读数）。

#### 关键进度计算与 6 段实测锚点水深校准
设当前视口高度为 $V_h$，破浪行程为 $D = \text{getDiveScrollVh}(W) / 100 \cdot V_h$，当传入由 `SmoothScroll` 实测得到的 `TransitionAnchors`（`{ midStart, midRange, abyssStart, abyssRange }`）时，`computeScrollMetrics` 同步输出 3 组序列进度及 6 段精确校准水深：

1. **三组序列擦洗进度**：
   - 破浪序列（Segment B）：$\text{diveProgress} = \text{clamp}(\text{scrollY} / D,\ 0,\ 1)$，$\text{sequenceT} = \text{clamp}((\text{diveProgress} - 0.015) / 0.945,\ 0,\ 1)$
   - 中层过渡序列（Segment D）：$\text{midProgress} = \text{clamp}((\text{scrollY} - \text{midStart}) / \text{midRange},\ 0,\ 1)$，$\text{midSeqT} = \text{clamp}((\text{midProgress} - 0.02) / 0.94,\ 0,\ 1)$
   - 深海过渡序列（Segment F）：$\text{abyssProgress} = \text{clamp}((\text{scrollY} - \text{abyssStart}) / \text{abyssRange},\ 0,\ 1)$，$\text{abyssSeqT} = \text{clamp}((\text{abyssProgress} - 0.02) / 0.94,\ 0,\ 1)$
2. **6 段真实世界校准水深（`0000m → 0260m → 0550m → 0856m → 1450m → 1800m → 2000m`）**：
   - **触底锁死校验**：当 `atBottom = scrollY >= maxScroll - 2` 时，强制锁定 `scrollProgress = 1`、`deepProgress = 1`、`depthRatio = 1`，确保任何屏幕或字体加载场景均能稳定触达 `2000m`；
   - `scrollY <= D`（破浪下潜）：`0m → 260m`（`sequenceT > 0.2` 后经 `smoothstep(0.2, 1.0, sequenceT) * 0.13`）；
   - `D → midStart`（透光浅域 `#story`）：`260m → 550m`（`depthRatio: 0.13 → 0.275`）；
   - `midStart → midEnd`（中层过渡跑道）：`550m → 856m`（`depthRatio: 0.275 → 0.428`）；
   - `midEnd → abyssStart`（中层 `#projects` + `#lab`）：`856m → 1450m`（`depthRatio: 0.428 → 0.725`）；
   - `abyssStart → abyssEnd`（深海过渡跑道）：`1450m → 1800m`（`depthRatio: 0.725 → 0.90`）；
   - `abyssEnd → maxScroll`（深海终点站 `#now` + `#contact`）：`1800m → 2000m`（`depthRatio: 0.90 → 1.00`）。
3. **潜入态翻转阈值**：`isSubmerged = (sequenceT >= 0.54) || (diveProgress >= 0.98)`（真实浪峰越过顶部导航栏约 8% 高度时触发）。

#### 14 点标定水线轨迹与双画幅 `object-fit: cover` 投影
为了使首屏文字的水下折射分界线与真实破浪视频中的波浪弧面**像素级贴合**，开发团队预先从破浪帧序列左侧文字区（$x \in [5\%, 45\%]$）逐帧标定了 14 个关键点 `WATERLINE_CURVE`（从 `[0.0, 1.04]` 画面底部外一路上升至 `[0.6, -0.06]` 画面顶部外），段间采用三次 Hermite `smoothstep` 插值得到图像空间归一化纵坐标 $y_{\text{img}}$。

`mapCoverYToViewport` 会根据当前 `getMediaVariant(W, H)` 选择对应的源视频纵横比（`DIVE_VIDEO_ASPECT = 16/9` 或 `PORTRAIT_VIDEO_ASPECT = 9/16`）精确还原 `object-fit: cover` 的纵向裁剪：
- 若视口比源画幅更宽（$\text{vpAspect} > \text{srcAspect}$），上下被等量裁剪，映射公式为：
  $$y_{\text{vp}} = (y_{\text{img}} - 0.5) \cdot \frac{\text{vpAspect}}{\text{srcAspect}} + 0.5$$
- 若视口等于或窄于源画幅，纵向 1:1 完整可见，$y_{\text{vp}} = y_{\text{img}}$。

### 5.2 4K 双编码 / 双画幅共享 Canvas 电影舞台（`src/components/ocean/OceanWorldStage.tsx`）

背景舞台固定在 `fixed inset-0 z-0 bg-[#021428]`，通过 `useSyncExternalStore` 响应式监听视口与旋转方向以自动切换 `landscape` / `portrait` 媒体管线：

1. **静态海报兜底层**：按当前画幅加载 `/cinema/keyframes/{variant}/01-surface.webp`，并在 `diveProgress > 0.15` 后自动设置 `visibility: hidden` 退出绘制层。
2. **共享序列擦洗 Canvas（`diveCanvasRef` — 渲染 Segment B / D / F）**：
   - 使用 `getContext("2d", { alpha: false })` 并开启 `imageSmoothingQuality = "high"`；全端统一 `maxDpr = 2` Retina 清晰度；
   - `drawCoverImage(ctx, img, cw, ch, fp.x, fp.y)` 支持动态焦距点（横屏使用 `getSequenceFocalPoint()` 插值，竖屏专拍素材居中 `0.5, 0.5`）；
   - **三段分阶段懒加载调度（`createSequenceStore`）**：
     - 每个序列挂载时先立即预热首尾边界帧（`0` 与 `count - 1`）；
     - 桌面端唤醒阈值：`seqDescent` 在 `diveProgress >= 0.35`、`seqAbyss` 在 `midProgress >= 0.25`；
     - 移动端延迟唤醒阈值：`seqDescent` 在 `diveProgress >= 0.85`、`seqAbyss` 在 `midProgress >= 0.75`，避免抢占首屏破浪带宽与解码线程；
   - **移动端 24 关键帧采样 + 动态显存回收（`evictInterior()`）**：
     - 桌面端（6 并发）：全量加载 72 帧；
     - 移动端或 `saveData`（2–3 并发）：抽取 24 个均匀分布关键帧（步长 2/4 覆盖，传输减半、RAM 封顶 `< 90 MB`）；当移动端滑离前序过渡跑道后（如 `midProgress > 0.55` 回收 `seqDive`，`abyssProgress > 0.6` 回收 `seqDescent`），`evictInterior()` 自动释放中间帧仅保留首尾边界帧，确保同一时刻最多只有 1 个过渡序列驻留内存；
   - **事件驱动绘制**：桌面端随粒子 rAF 循环按需绘制，移动端与 `prefers-reduced-motion` 完全通过 `subscribeScrollMetrics` 回调在单帧内调度（`scheduleMobileRender`），静止时 0 帧空转。
3. **4 个 4K HEVC / 2K H.264 双编码循环视频层（Segment A / C / E / G）**：
   - 每个 `<video>` 内嵌双 `<source>` 声明：优先请求 4K/超清 HEVC（`type='video/mp4; codecs="hvc1"'`，适合 Apple Safari / 现代硬件解码），不兼容时自动回退至 2K H.264（`.mp4`）；
   - **深海循环零卡顿无缝剪接**：`abyss-loop`（横竖屏 2000m 座头鲸循环）采用零 B-frame 无缝拼接编码，彻底消除了循环尾部的 1.2s 冻结帧并同步校准首帧海报 `04-abyss.webp`；
   - 采用 `preload="none"` + `visibility: hidden`（通过 `syncWrapVisual` 同步控制可见性）与单解码器移动策略（`prewarmWindow` 移动端 `0.88`、桌面端 `0.78`），避免多路高码率视频争抢硬件解码管线；
   - 保持 0 形变静态 `object-cover` + 阶段性 `objectPosition`，实现视频与 Canvas 之间 **0.0px 无跳变交接**。
4. **水平方向性可读性遮罩 + 光学防色带抖动层（`depthVeilRef` & `OPTICAL_DITHER_URI`）**：
   - 横向遮罩 `linear-gradient(90deg, ...)` 重点保护左侧排版区（左侧最高 `0.32`，右侧极清透仅 `0.01~0.04`），进入过渡跑道时自动消退 `78%~82%` 让位于鱼群与鲸鱼；
   - 桌面端额外叠加 `opacity-[0.022]` 的 `mix-blend-overlay` 内联 SVG 分形噪点层，消除深海大面积蓝黑渐变的 8-bit 色彩断层（Banding）。
5. **桌面端专属气泡与深海海雪 Canvas（`motesCanvasRef`）**：
   - 移动端/触控/减弱动态模式下直接 `display: none` 彻底禁用粒子画布；桌面端保留 28 个微粒子，并在 `inAbyss = smoothstep(0.35, 0.9, abyssProgress)` 时从上升气泡自然演变为缓降深海海雪（速度 `0.45x`、半径 `0.78x`）。

### 5.3 双电影过渡跑道（`src/components/ocean/OceanTransitionRunway.tsx`）
在「透光浅域 → 蔚蓝中层」与「蔚蓝中层 → 深海之境」之间插入两条 `sticky top-0 h-[100svh] md:h-screen` 沉浸式叙事跑道：
- **空间避让构图**：文案容器严格左对齐（`justify-start max-w-lg`），将右侧画面 100% 让位于鱼群掠过与座头鲸浮现；
- **事件驱动脏检查显隐**：订阅 `subscribeScrollMetrics()`（静止时零 rAF），根据 `midProgress` / `abyssProgress` 在 `[0.16, 0.36]` 淡入、`[0.68, 0.88]` 淡出并叠加轻微纵移，仅在透明度变化 `> 0.002` 或位移变化 `> 0.1px` 时写入 DOM。

### 5.4 事件驱动双层 DOM 光学水线折射（`src/components/ocean/HeroSkySection.tsx`）

同一套 Hero 排版渲染了两份完全重合的 DOM，全面接入 `subscribeScrollMetrics()` 实现**静止零空转 rAF**：
- **桌面端完整光学折射路径**：
  - **Layer A（水上清晰深海蓝 `#0a2544`）**：动态应用 `maskImage: linear-gradient(175deg, black (linePct-3.6)%, transparent (linePct+3.4)%)`，严格只显示在波浪水线**上方**；
  - **Layer B（水下柔光纯白 `text-white/92`）**：应用反向 `maskImage` 严格只显示在波浪水线**下方**，同时挂载隐藏的 SVG 光学折射滤镜 `url(#ocean-water-refract)`；仅当处于水线跨越或水下可见窗口（`sequenceT > 0.22 && globalOpacity > 0.02`）时按需启动 `tickRipple` rAF 驱动 `<feTurbulence>` / `<feDisplacementMap>` 水波折射（最高 `scale = 9.5` + `1.45px` 模糊），退出窗口或回到顶部即刻停止 `rippleRafId`。
- **移动端纯 GPU 快路径（`isMobilePerfMode()`）**：
  - 彻底绕过 SVG CPU 滤镜、`blur()` 与动态渐变 `mask-image`，改用纯 GPU 合成的 `clip-path: inset(...)` + `opacity` + `translate3d` 实现丝滑水线切换，并结合 `scrollChanged` 脏检查在静止帧实现零样式写入。

### 5.5 双模平滑滚动、2000m 触底校准与嵌套滚轮穿透（`SmoothScroll.tsx` + `OceanDepthGauge.tsx` + `OceanHud.tsx`）
- **多源高度同步（解决 Lenis 无法滑到底部 2000m 问题）**：`SmoothScroll` 同时对 `<main>` 与 `document.body` 挂载 `ResizeObserver`、监听 `document.fonts.ready`，并在 `onLenisScroll` 回调中实时比对 `document.documentElement.scrollHeight`，一旦高度变化立即重测 `TransitionAnchors` 并调用 `lenis.resize()` 刷新最大滚动边界。
- **桌面端 Lenis + 嵌套滚轮穿透**：
  - 启用 Lenis 惯性滚动（`duration: 1.2`、指数缓出 `1.001 - 2^(-10t)`、`wheelMultiplier: 0.9`、`touchMultiplier: 1.35`）；
  - 配置 `prevent(node)` 检测 `[data-lenis-scrollable]` 容器：当 README 抽屉、AI 对话框或终端历史框存在可滚动内容（`scrollHeight > clientHeight + 1`）时，自动放行原生内部滚轮而不触发页面滚动。
- **移动端原生滚动 rAF 合并与地址栏防抖**：移动端禁用 Lenis 使用 OS 原生惯性滚动，将高频 `scroll` 事件合并至每帧最多 1 次 `requestAnimationFrame`；`onResize` 忽略移动端浏览器地址栏伸缩导致的 `< 140px` 高度抖动。
- **跑道感知分速自动潜行（`isInsideDiveRunway`）**：
  - 当处于任一过渡跑道内（`#surface`、`#transition-midwater`、`#transition-abyss`）时，自动潜行以匀速滑过序列帧（桌面 `0.36 * vh/s`、移动端 `0.32 * vh/s`）；离开跑道进入文字阅读区后回落为舒缓巡航（桌面 `210px/s`、移动端 `190px/s`），遇用户手动滚动/按键立即交还控制权。
- **事件驱动 HUD 与深度表盘**：
  - `OceanDepthGauge` 与 `OceanHeader`、`CommandPalette` 及各章节 Eyebrow 统一消费 `src/lib/oceanChapters.ts` 维护的 7 章节单一元数据数据源（`01 SURFACE` → `07 SEABED`）；
  - `OceanHud` 新增基于滚动事件的空闲自动淡隐（`data-idle="true"`），页面静止后自动降低透明度与缩放，鼠标悬停或焦点进入立即恢复；
  - `PortfolioHomeShell.tsx` 抽取为首页 `/` 与草稿预览 `/preview` 共享的海洋舞台外壳（支持 `disableLiveRefresh` 防止草稿被线上海量缓存覆盖）。

---

## 6. 核心交互组件与物理动效工程

### 6.1 纯 CSS 3D 曲面圆柱环幕（`src/components/ui/CircularCarousel.tsx`）

`CoralProjectsSection` 使用的 3D 开源作品展廊是一个独立、零 WebGL 依赖的高性能物理组件，核心技术要点如下：

1. **曲面细分几何与全端自适应（`TILES = 8` / `curveSegments`）**：
   - 将每张卡片沿弧线方向切分为最多 `TILES = 8` 个微平面条（带 `OVERLAP = 2.5px` 重叠消除亚像素接缝），按圆心角 $\alpha = \text{center} / \text{bend}$ 计算弦向位移 $R\sin\alpha$、径向凹陷 $-R(1-\cos\alpha)$ 与切向旋转角，使普通 HTML/React DOM 卡片真正贴合在圆柱曲面上；
   - **移动端/平板响应式自适应**：支持 `curveSegments` Prop，`CoralProjectsSection` 通过媒体查询监听 `<768px` 与 `<1024px` 断点——移动端自动切换为 `curveSegments = 3`（3 段弯折叶片保 60fps 流畅）、紧凑卡宽 `204px`（平板 `236px` / 桌面 `272px`）、关闭鼠标悬停视差（`parallax = 0`）并缩减容器高度；
   - **环形槽位补齐**：当 GitHub 仓库数不足 8 个时（例如 4 个仓库），`CoralProjectsSection` 自动按周期重复扩展至至少 8 个槽位（45° 间距），保证 3D 圆柱饱满对称，且 `focusRepoByIndex` 会计算最短圆周距离跳转。
2. **240Hz 子步长弹簧阻尼物理引擎**：
   - 拖拽释放后采用指数衰减惯性滑行（$\tau = 0.18 + 1.5 \cdot \text{momentum}$），速度低于 `SETTLE_SPEED = 9` 时自动吸附（`snap`）到最近卡片；
   - 吸附与点击聚焦使用临界阻尼弹簧积分器（`SPRING = 118`，$c = 2\sqrt{k}$，子步长 $h \le 1/240\text{s}$），杜绝高刷或掉帧时的数值爆炸；
   - 拖拽高速旋转时叠加动态径向扩张（`stretch`）与鼠标指针视差俯仰角（`yaw`/`pitch`）。
3. **深度雾化与背面渲染**：
   - 每帧根据卡片法线朝向 $\cos(\text{worldAngle})$ 写入 CSS 变量 `--cc-depth`，驱动后排卡片平滑融入深海背景色 `#04253e`；
   - 支持双面渲染（`renderCard` 正面 + `renderBackface` 海洋网格背面），穿过圆柱缝隙可见背面结构。
4. **按需唤醒与零空转节能**：
   - 结合 `IntersectionObserver`（`threshold: 0.08`）、`document.visibilitychange` 与 `ResizeObserver`，组件滚出视口、切后台或物理静止时自动停止 `requestAnimationFrame`。
5. **里程表数字滚轮（`CarouselDigits`）**：通过 `translateY(-digit * 10%)` 实现 0-9 纵向滚动计数动画。

### 6.2 模块化作品展廊、零依赖 Markdown 解析器与 SVG 工程原理图（`src/components/ocean/projects/`）
`CoralProjectsSection` 已拆分为 4 个职责清晰的子模块：
- **`CurvedRepoCards.tsx`**：3D 曲面卡片内容渲染与语言色彩标签；
- **`RepoSchematicSvg.tsx`**：4 套定制高精度单色/冰蓝 SVG 工程原理图（无外链图片依赖）；
- **`CleanMarkdownViewer.tsx`**：内置轻量 Markdown 引擎（`h1`~`h3`、带一键复制的围栏代码块、GFM 表格、GitHub Alerts、自动过滤纯徽章图片行，并剥离原始 HTML 防止 XSS）；
- **`ProjectReadmeDrawer.tsx`**：通过 `createPortal(..., document.body)` 挂载在 `z-[90]` 顶层抽屉，完整覆盖导航栏与深度标尺。

### 6.3 WebGL2 液态玻璃滑动确认控件（`src/components/ui/SlideCommit.tsx`）
用于联系表单防误触提交，已升级封装自 `src/components/liquid-glass/glass-slide-to-confirm.tsx`（`@ui-sdk/react` WebGL2 光学折射引擎）：
- **状态机与视觉折射**：完整保留 `idle` → `pending` → `done`（停留后自动复位）或 `error`（异常回弹反馈）业务状态流转，滑块胶囊在拖动时实时渲染物理级 WebGL2 光学折射与边缘高光；
- **无障碍与多端兼容**：支持键盘操作与屏幕阅读器播报，在不支持 WebGL2 或开启 `prefers-reduced-motion` 的环境下自动降级为平滑 CSS 玻璃态交互。

### 6.4 AI 数字分身、0-Token Ocean Copilot 指令与极客终端（`ReefLabSection.tsx` + `ChatSlashMenu.tsx` + `chatCommands.ts`）
- **双模式切换**：苹果风格分段控制器（`AI 数字分身` / `极客终端`）。
- **AI 模式**：
  - 统一精简窗口状态栏为 `五级响应漏斗 · 实时在线`（`HYBRID MEMORY · ONLINE`），并在输入区上方提供快捷指令引导条（Quick Guide Bar）；
  - **0-Token Ocean Copilot 自然语言指令与 `/` 斜杠技能菜单（`chatCommands.ts` + `ChatSlashMenu.tsx`）**：
    - 在调用 `/api/chat` 之前，客户端优先执行本地零延迟、零 Token 意图识别，同时支持中英文自然语言（如“潜到 800 米”、“暂停音乐”、“切英文”、“开启自动潜行”）与 `/` 斜杠技能菜单（输入 `/` 弹出键盘可导航浮层，支持 `/help`、`/dive <米数>`、`/auto`、`/where`、`/en`、`/zh`、`/music`、`/terminal`、`/cmd`、`/clear` 及各章节直达）；
    - 内置**长问题防误触护栏（Long-Query Guard）**：对非 `/` 开头的长问句（`length > 44`）自动跳过本地指令匹配，避免正常技术问答被关键词误拦截；
  - 维护最近 6 轮对话上下文发送至 `/api/chat`，支持 4 个可在后台 CMS 动态配置的预设快捷提问；
  - **每条回复自带来源脚注**：在每条助手消息气泡底部显示细微圆点（云端为琥珀金、本地/缓存/指令为翠绿、安全拦截为护盾标识）与引擎来源标注（`knowledge-base`、`qa-cache`、`cloud`、`local-fallback`、`moderation`）。
- **终端模式（`CAELSEN-OCEAN SHELL v3.0`）**：支持 `help`、`whoami`、`neofetch`、`ls projects`、`esp32`、`offduty`、`depth`、`dive`（直接启动自动潜行）、`surface`（返回 0m 海面）、`clear`。

### 6.5 全局命令面板（`CommandPalette.tsx`）与数字名片
- 按 `⌘K` / `Ctrl+K` 呼出模糊搜索面板，一键跳转 0m~2000m 任意深度、启停自动潜行、切换背景音乐、切换中英文、打开 GitHub。
- 点击联系区社交卡片可通过 `createPortal` 弹出 Apple NameDrop 风格的深海玻璃数字名片，支持一键复制联系标识与外部协议唤起。

---

## 7. 双引擎音频与高精度歌词同步系统

### 7.1 背景音乐引擎（`src/lib/music.ts` — `BackgroundMusicEngine`）
单例模式管理全局背景音乐（默认 *Starboy*）：
- **多格式自动回退**：依次探测 `/audio/starboy.m4a` → `.mp3` → `.wav`，全部缺失时进入 `missing` 状态并弹出友好提示。
- **浏览器自动播放合规与多端解锁**：
  1. 页面加载立即尝试静音起播后 `fadeVolume` 850ms 三次缓出淡入；
  2. 监听 `canplay` 与 `visibilitychange` 防止后台标签页竞态失败；
  3. 监听 `WeixinJSBridgeReady` 事件，在微信内置浏览器实现真自动播放；
  4. 遭遇浏览器 `NotAllowedError` 时进入 `awaiting-gesture` 状态，绑定 `pointerdown`/`mousedown`/`click`/`touchend`/`keydown` 五重监听（自动忽略 `[data-music-control]` 内部点击），用户任意首次交互即刻解锁并淡入。
- **性能隔离的 12Hz 播放时钟**：`subscribeTime` 通过 rAF 节流至每 `80ms`（~12.5Hz）向 `OceanHud` 推送 `{ currentTime, duration }`，无订阅者时自动停表，主页面零重渲染。
- **音量持久化**：用户拖动音量条实时保存至 `localStorage["cael-starboy-volume"]`。

### 7.2 服务端歌词管线与二进制 FLAC 解析（`src/app/api/lyrics/route.ts`）
`/api/lyrics` 实现了一套极具工程深度的**四级歌词获取与时间轴对齐管线**：
1. **本地 LRC 优先**：扫描 `public/audio/` 下的 `starboy.lrc` 或任意 `.lrc` 文件。
2. **手写二进制 FLAC 解析器（`inspectFlacMetadata`）**：若存在 `.flac` 母带文件，直接读取二进制流校验 `fLaC` 魔数，遍历 Metadata Block：
   - Block Type `0` (`STREAMINFO`)：按位解码采样率（20 bit）与总采样数（36 bit）算出精确时长；
   - Block Type `4` (`VORBIS_COMMENT`)：解析小端序键值对，提取 `TITLE`、`ARTIST`、`ALBUM` 及内嵌的 `LYRICS`/`SYNCEDLYRICS`/`LRC` 标签。
3. **12 小时内存缓存**：命中直接返回，减少外部请求。
4. **LRCLIB 精确匹配与自动起唱对齐**：
   - 优先直取已验证的 `lrclib.net/api/get/3593882`（230.453s Clean 母带，原曲人声起唱点 `21.03s`）；
   - 回退至 `lrclib.net/api/search` 按时长误差 `<= 3s` 筛选，并按首句人声与 `21.03s` 的差值排序；若差值 `> 1.5s`（如 15.7s 短前奏剪辑版），自动计算 `extraShiftSec` 补偿偏移！

### 7.3 客户端 LRC 解析与同步（`src/lib/lrc.ts` + `OceanHud.tsx`）
- **智能裁剪偏移**：由于 `starboy.m4a` 裁剪了前 `10.0s` 前奏，若 LRC 未包含 `[offset:...]` 或 `#trimmed` 标记且首句人声 `>= 12.0s`，自动整体左移 `-10s` 并叠加 `extraShiftSec`。
- **双语歌词自动合并**：时间戳相差 `<= 0.08s` 的相邻非空行自动合并为 `text` + `subText`。
- **O(log N) 二分查找 + 0.08s 提前量**：`findActiveLyricIndex` 使用 `currentTime + 0.08` 做二分查找，使歌词切行精准落在人声起音点。
- **用户自定义导入**：HUD 面板支持本地上传 `.lrc/.txt` 文件并持久化至 `localStorage["cael-starboy-lrc"]`。

### 7.4 程序化 Web Audio 海洋音效引擎（`src/lib/sound.ts` — `OceanSoundEngine`）
零音频文件依赖，完全基于 Web Audio API 实时合成：
- **粉红噪声海浪底噪**：采用 **Paul Kellet 7 极点 IIR 滤波器算法**生成 4 秒双声道循环粉红噪声缓冲区；
- **动态水深声学模拟**：串联低通 `BiquadFilterNode` + `0.16Hz` 正弦 LFO 调制浪涌起伏；`setDepth()` 根据水深将低通截止频率从水面 `920Hz` 平滑压低至水下 `240Hz`，LFO 调制深度从 `260` 降至 `70`，模拟入水闷音；
- **微交互合成音效**：`playHover()`（660→940Hz 45ms 水滴高音）、`playClick()`（510→240Hz 58ms 柔和气泡声）、`playToggle()`（上行/下行双态提示音）。

---

## 8. AI 数字分身五级漏斗、安全审核、知识库与自动整理引擎

为了在提供真实大模型对话智能的同时实现**内容安全合规、防伪造上下文注入、极低 Token 消耗、毫秒级响应与严格隐私保护**，项目构建了一套完整的 **5-Tier 安全护盾与混合记忆响应漏斗 + 55 条本地知识库 + Redis 模糊匹配缓存（含截断防污染与热点自动同义词扩展）+ AI 构建/本机与局域网 Ollama/每日增量整理 + AI 成本估算引擎**。

### 8.1 5-Tier 安全护盾与混合记忆响应漏斗（`src/app/api/chat/route.ts`）

```mermaid
flowchart TD
    Q["访客提问 (POST /api/chat)"] --> Guard["getTrustedClientIp() + 分布式 Redis 限流\n+ verifyChatTurn() 签名历史校验 + 语言/追问检测"]
    Guard --> T0{"Tier 0: 内容安全与反混淆护盾\nmoderationEnabled && moderateContent()"}
    T0 -- "命中违规/注入/PII探测 (0 Token)" --> R0["返回分级安全拒答 (engine: moderation)\n高危累计 3 次触发 15 分钟 Redis 冷却 (HTTP 429)"]
    T0 -- "安全放行" --> T1{"Tier 1: 本地知识库直出\nscore >= kbDirectThreshold (默认 0.76)\n且通过防劫持护栏"}
    T1 -- "命中 (0 Token, <5ms)" --> R1["pickKnowledgeAnswer()\n附带 signChatTurn() 签名返回"]
    T1 -- "未命中" --> T2{"Tier 2: Redis Q&A 缓存\n!isFollowUp && sim >= 0.82\n(含 altQuestions 同义词匹配)"}
    T2 -- "命中 (0 Token, ~15ms)" --> R2["touchQaCacheHit() 返回签名缓存\n第 2 次命中时 after() 异步扩写同义问法"]
    T2 -- "未命中" --> T3{"Tier 3: 云端大模型 + RAG\naiConfig.enabled && apiKey"}
    T3 -- "成功" --> R3["注入 Top-4 RAG 条目 (<=2600 字符)\n防污染检查后回填缓存并附带 turnSig 返回"]
    T3 -- "未配 Key / 超时 / 异常" --> T4["Tier 4: 本地规则兜底引擎\n隐私拦截 + RAG>=0.45直出 + 模板 + turnSig"]
```

- **对话轮次 HMAC 防伪签名（`signChatTurn` / `verifyChatTurn`）**：每条助手回复均附带 24 小时有效的 `turnSig`；多轮对话回传 `history` 时，服务端仅放行验签通过的助手历史消息，彻底阻断客户端伪造虚假助手回复进行角色越权或上下文注入。
- **可信 IP 与分布式限流**：通过 `getTrustedClientIp()` 提取平台可信 IP，结合 `rate-limit.ts` 在 Upstash Redis 上执行原子限流与 15 分钟高危安全冷却。

- **Tier 0 — 内容安全与反混淆护盾（`engine: "moderation"`, 0 Token, `<2ms`）**：
  - 在 `opsConfig.moderationEnabled` 开启时优先执行。先校验 IP 是否处于高危累计冷却期（10 分钟窗口内累计 3 次 `high` 级命中将进入 15 分钟冷却，返回 HTTP `429` + `Retry-After`），再交由 `moderateContent()` 进行反混淆归一化与 11 类分级拦截。
- **Tier 1 — 本地知识库直出（`engine: "knowledge-base"`, 0 Token, `<5ms`）**：
  - 仅在非上下文追问时触发；**三类特权例外**可绕过 `isFollowUp` 限制直接命中：完全精确匹配（`matchedBy === "exact"`）、隐私红线条目（`kb-privacy-redline`）以及高分日常寒暄（`score >= 0.78`）。
- **Tier 2 — Redis 自动 Q&A 缓存命中与热缓存同义词扩展（`engine: "qa-cache"`, 0 Token, `~15ms`）**：
  - 检索历史由云端大模型生成的问答缓存（同语言 `locale` 匹配，同时比对主问题 `question` 与扩展同义问法 `altQuestions`，规范化完全一致 `score = 1` 或相似度 `>= 0.82`）；
  - **热缓存异步扩写（`autoExpandHotCache`）**：当某条缓存达到第 2 次命中（`hits >= 1`）、尚未生成 `altQuestions` 且后台开启自动扩写开关时，利用 Next.js `after()` 在响应返回后**非阻塞异步**调用 `expandCacheSynonyms()` 生成 6–8 条同语言同义问法并写回，提升后续同义问法模糊匹配命中率。
- **Tier 3 — 云端大模型 + 本地知识库 RAG 注入（`engine: "cloud"`）**：
  - 从 `ragMatches` 中按相关度取最多 Top-4 条知识条目（总字符数上限 `2,600`），作为 `[Verified Personal Knowledge Base Facts]` 注入 System Prompt 尾部，严禁模型编造奖项或泄露隐私；
  - 由 `src/lib/server/llm-payload.ts` 统一构造上游请求：为思考型模型（DeepSeek Reasoner/Flash、Qwen3、Gemini 2.5/3 等）应用最小 `max_tokens` 下限防截断，优先下发 `thinking: { type: "disabled" }` 并在中转站返回 400/422 时自动剥离重试，同时附加 `Connection: close` 避免 Serverless 复用过期长连接引发的对端断连，并对瞬态网络/502–504 做短退避重试；
  - 若为非追问的独立问题且同时通过 `isLikelyModerationOrRefusalReply(reply)` 与 `isCacheableCloudReply()`（拦截 `finish_reason=length/max_tokens`、流中断、过短存根、未闭合代码块与截断标点）双重防污染检查，异步通过 `upsertQaCache` 写入缓存。
- **Tier 4 — 本地兜底引擎（`engine: "local-fallback"`）**：
  - 内置隐私探询兜底拦截 → 若 `topRagMatch.score >= 0.45` 直接返回对应知识库正文 → 按技术/项目/硬件/娱乐/联系关键词路由至结构化本地模板回复。

### 8.2 知识库语料体系与抽象提示词设计规范（`src/data/knowledge-base.json`）
- **55 条精选知识（12 类）**：
  - 覆盖 `日常寒暄`、`个人故事`、`AI工作流`、`硬件项目`、`开源工具`、`技术栈`、`装备与审美`、`比赛与规划`、`硬件与比赛`、`性格与生活`、`社交与边界`、`联系方式`（含终端、海洋深度、Deep Bridge、蓝图仓、ESP32/RDK X5/STM32、黑客松与快捷回复条目），直出精度阈值平衡至 `0.76` 并补充口语化关键词。
- **多变体回复与防重复彩蛋**：其中 8 条高频条目配置了 `variantsZh` / `variantsEn` 数组及 `repeatReplyZh` / `repeatReplyEn` 重复追问提示语。
- **System Prompt 工程约束规范（`DEFAULT_SYSTEM_PROMPT`）**：
  - **第三人称数字分身视角约束**：严格限定模型以第三人称「站长 AI 分身」口吻与访客交流，禁止以第一人称直接扮演站长本人或越权作出承诺；
  - **按需触发的领域信息静默策略（Topic-Gated Disclosure）**：对非核心工程类的个人生活/兴趣字段实施条件触发控制——仅当访客显式询问对应领域时才按知识库事实作答，在常规寒暄与技术交流中绝不主动抛出无关人设细节；
  - **PII 敏感信息防泄漏护栏（Privacy Redline Guardrail）**：在 Prompt 与规则层双重界定个人可识别信息（PII）及未公开背景信息的保护边界，遇越界探询时统一执行礼貌拒答并引导回公开工程项目话题。

### 8.3 Tier-0 内容安全与多通道反混淆护盾（`src/lib/moderation.ts`）
为抵御恶意刷屏、人身攻击、Prompt 越狱与 PII 隐私探测，系统在调用任何大模型之前内置零 Token 规则护盾，并在 `/api/chat` 与 `/api/contact` 两条公开入口统一加固：
1. **多通道反混淆归一化（`normalizeForModeration`）**：
   - 先执行 Unicode `NFKC` 标准化、去除变音/组合附加符并剥离零宽控制字符（`\u200B–\u200F`、`\uFEFF` 等）；
   - 将常见绕过用的形近字符、象形 Emoji、字母数字替换与插字符拆字组合统一还原为标准文本；
   - 生成多套平行检测视图：`rawLower`（小写原文）、`asciiDeobfuscated`（消除英文缩写间的 `.`/`_`/`*` 等插字符号同时保留词边界）、`compact`（彻底清除空白与符号用于连续短语匹配），有效拦截跨字拆分与变形绕过。
2. **11 类分级策略与双响应档位（`soft_deflect` / `hard_refuse`）**：
   - 支持 **`custom_blocked`（管理员自定义拦截词，最高优先级）**、恶意攻击与引战、违规/NSFW、**`privacy_doxxing`（PII 探测与反人肉，仅在 `channel: "chat"` 启用，避免误拦联系表单中访客填写的自身联系方式）**、`prompt_injection`（越狱与 System Prompt 套取拦截）以及 `spam_promo`（20+ 连字符灌水与引流广告）；
   - 按 `severity`（`high` / `medium`）决定是否计入 IP 冷却计数，并依据 `locale`（中/英）从候选模板库以确定性哈希挑选礼貌拒答或事实澄清文案；
   - 留言接口 `/api/contact` 同步复用加固后的反混淆引擎（对称校验姓名、联系标识与正文，受后台 `contactModerationEnabled` 独立开关控制）。
3. **防缓存污染守卫（`isLikelyModerationOrRefusalReply`）**：
   - 在 Tier-3 云端回复准备写入 Redis Q&A 缓存前执行模式检测，防止云端模型输出的安全拒答或越狱拦截回复污染公共缓存。

### 8.4 检索引擎算法与 5 大防劫持护栏（`src/lib/knowledge.ts`）

#### 检索与相似度评分管线
1. **文本规范化与双语分词（`normalizeQuestion` / `extractContentTokens`）**：
   - 去除标点空白与中文句尾语气助词（`吗/呢/吧/啊/呀/哦/哈/嘛/啦/么`），剥离中英文停用词（如 `请问一下`、`怎么`、`what`、`about`）；
   - 中文连续片段切分为对称 2-gram + 短词，英文提取 `[a-z0-9]` 单词（保留单字母 `c` 语言）。
2. **混合问题相似度（`computeQuestionSimilarity`）**：
   - 包含度信号（长度 `>= 4` 且包含比率 `>= 0.6` 时返回 `0.72 ~ 0.95`）；
   - 否则采用加权组合：**`0.7 * Dice + 0.3 * Overlap`**（兼顾精确匹配与短问题命中长规范问法）。
3. **语料级 IDF 关键词与 BM25-lite 正文评分（`searchKnowledgeBase`）**：
   - `matchEntryKeywords` 执行英文词边界正则匹配与**跨度去重**（优先保留更长、更具体的关键词，避免重叠子串重复计分）；
   - 统计全库文档频率计算归一化 IDF 权重（`[0.4, 1.0]`），同时对标题与正文计算 `bodyScore`（覆盖度 + 词数平方根密度归一化），合成用于 Tier 3 召回的 `ragScore`。

#### 5 大防劫持护栏（Block Tier-1 Hijacking）
1. **上下文追问拦截（`isContextDependentFollowUp`）**：多轮对话中遇到短句（`<= 4` 字）或追问起手词（如“展开讲讲”、“为什么”、“what about”），跳过单轮直出与缓存，交由云端模型结合上下文回答。
2. **日常寒暄防劫持**：若排名第 1 的候选为 `日常寒暄`（如“你好，某个开源项目如何架构？”），只要存在实质条目得分 `>= 0.58`，立即让贤给实质条目；长句子问候也会压低寒暄分至 `0.45`。
3. **通用概念与单通用词拦截**：
   - 匹配通用百科句式 `GENERAL_CONCEPT_RE`（如“什么是 ESP32”、“某通用技术原理是什么”）且不含站点主体或专有项目名 `PERSONAL_OR_PROPRIETARY_RE` 时，Tier 1 直出分强行封顶 `0.56`，路由至 Tier 3 云端大模型回答；
   - 仅命中单个通用关键词（如 `esp32`）不再独发触发 Tier 1，除非其为站点自有专有项目名（`PROPRIETARY_KEYWORDS`，如 `portconsole`）或包含明确主体指代。
4. **未知英文/技术词惩罚**：若问题中出现条目全部文本均未包含的 3+ 字符英文技术词，直接扣除 `0.22` 直出分，避免强答未知概念。
5. **复杂多意图与歧义交接**：长问句（中文 `> 48` 字或英文 `> 24` 词）、多问号、对比句式，或 Top-1 与 Top-2 分差 `< 0.05` 的胶着歧义，自动清空 `directHit` 转交 Tier 3 RAG 综合作答。

#### 会话去重变体轮换与规范分类排序（`pickKnowledgeAnswer` · `sortKnowledgeEntriesByCategory`）
- 按顺序合并主答案与变体池，过滤近期助手消息已出现过的文本；
- 若同一话题重复命中次数超过变体池上限或池已耗尽，返回 `repeatReply` 幽默提示（如引导使用“展开讲讲”切换云端深挖）；寒暄类条目在未使用变体中随机抽取，防止生硬复读；
- **规范分类排序与 5 分钟最近编辑置顶**：`knowledge.ts` 与 `kb-repo.ts` 统一通过 `sortKnowledgeEntriesByCategory()` 按预定义分类顺序（及条目更新时间）规范化持久化排序；后台 `KnowledgeTab.tsx` 额外支持 **5 分钟最近编辑置顶**（`RECENT_PIN_DURATION_MS = 5 * 60 * 1000`），新创建或刚保存的条目在 5 分钟内高亮置顶便于连续微调，过期后自然归位至其规范分类区间。

### 8.5 AI 知识库智能构建、本地 Ollama 路由与每日自动整理器

#### 1. AI 知识构建与缓存精炼（`src/lib/kb-ai-prompts.ts` & `src/lib/server/kb-ai.ts`）
- **自由文本批量构建（`ai-generate`）**：将零散笔记或长段描述拆解为 1–5 条结构化双语 `GeneratedKbDraft`（自动归入 11 大分类、提取同义问法与关键词、可选强制第三人称分身视角，并与现有库做本地相似度冲突提示）。
- **单条缓存同义词扩展（`ai-expand-cache`）**：为已缓存问答自动生成 6–8 条同语言地道问法写入 `altQuestions`。
- **缓存精炼转正（`ai-promote`）**：将高价值访客问答提炼为规范双语知识条目草稿，经管理员微调后并入知识库。

#### 2. 本机与局域网 Ollama 自动发现与隔离策略（`apps/apple-native/Sources/Core/LocalOllamaClient.swift`）
- **云端与本地彻底隔离**：Web 端 `/admin` 仅管理线上云端 AI 服务商（7 项官方预设 + 多自定义配置档 + `ai-models.ts` 对话模型过滤排序），已移除历史 Web 侧 `ollama-admin.ts` 残留；本机/局域网 Ollama 能力完全收敛至主力 Apple Native 客户端中，绝不污染公开站配置。
- **零配置局域网自动发现与 Ollama-first 透明回退**：Apple Native 内置绕过系统代理的并行子网扫描器与反向 DNS 平台识别（Mac / Windows / 局域网主机一键设备卡片），控制台知识库 AI 动作统一采用 Ollama-first 策略并在不可达时透明回退云端。

#### 3. AI 知识库整理器与每日增量调度（`kb-organizer.ts` · `kb-organizer-service.ts` · `/api/schedules/organize-kb`）
```mermaid
flowchart LR
    Cron["Vercel Schedules\n每日 03:00 Asia/Shanghai\n(executionId 幂等锁)"] --> Gate{"增量门控\n未审缓存 >= 3 或距上次 >= 7天?\nkbVersion 变更且有候选对?"}
    Gate -- "无变更" --> Skip["0 Token 跳过\n记录摘要"]
    Gate -- "触发扫描" --> Scan["云端 LLM 并发分析\n1) 缓存归类吸收 (<=25条)\n2) 0-Token 本地预筛后查重 (<=12对)"]
    Scan --> Split{"置信度分级"}
    Split -- "缓存吸收 >= 0.90" --> Snap["pushKbOrganizerSnapshot()\n自动备份近 3 份完整快照"] --> AutoApply["自动吸收同义问法/关键词进 KB"]
    Split -- "缓存吸收 < 0.90\n或 全部重复条目合并" --> Stage["写入 pendingAbsorptions / pendingDuplicates\n严禁静默删除，等待人工审批"]
```
- **0-Token 本地查重预筛（`findLocalDuplicateCandidates`）**：基于中英文 2-gram + 词集合计算回答（`0.55`）、问题（`0.30`）、关键词（`0.15`）的加权 Jaccard 相似度，最多筛选 12 对送交 LLM 复核；自动保护 `日常寒暄` 及所有含多变体/防重复提示的条目不被误合并。
- **版本哈希与回滚快照**：`computeKbVersion()` 对启用条目计算 FNV-1a 确定性版本指纹；每次自动或手动合并落库前自动生成包含完整 `entries` 与 `qaCache` 的快照（保留最近 3 份），支持在后台一键时空回滚（`organizer-restore`）。
- **凌晨三任务并发调度**：`/api/schedules/organize-kb` 使用 `Promise.allSettled` 并行驱动 ① AI 知识库增量整理、② `purgeExpiredTrash(30)` 清理超过 30 天的软删除数据、③ `runWeeklyBackupJob()`（每周日自动生成脱敏全量备份并以 Resend 邮件附件投递）。

#### 4. AI Token 与成本/省流估算引擎（`src/lib/ai-cost.ts`）
- **中英文混合 Token 估算（`estimateTokens`）**：按 CJK 字符 `0.75` Token/字、非 CJK 字符 `0.28` Token/字符估算，自动叠加约 `320` Tokens 的 System Prompt 基准开销；
- **主流模型定价与 7 日报表（`computeAiCostReport`）**：内置 DeepSeek、GPT-4o / 4o-mini、Gemini Flash、Qwen Plus 的百万 Token 输入/输出参考单价（CNY），按 `Asia/Shanghai` 日历统计近 7 日总调用量、云端花费、0-Token 省流比例 `zeroCostRate` 与等效节省金额 `totalSavedCny`。

---

## 9. 全栈后端 API 接口全景参考

### 9.1 公开、可观测性与定时调度接口（11 个）

| 路径 | 方法 | 限流 / 缓存 / 鉴权策略 | 核心功能与行为说明 |
| :--- | :--- | :--- | :--- |
| `/api/site-content` | `GET` | `Cache-Control: no-store` | 返回最新合并后的 `{ content: SiteContent, meta: PublicRuntimeMeta }`，供 `SiteContentBridge` 热刷新 |
| `/api/github` | `GET` | 默认 `s-maxage=60, stale-while-revalidate=120`；`?fresh=1` 时 `no-store` | 同步 GitHub 用户资料、非 Fork 公开仓库（过滤 `hiddenRepos`）、按 `featuredTopics` / `defaultFeaturedNames` 精选并排序、语言统计；有 Token 时走 GraphQL 获取 140 天贡献热力图，无 Token 时从 Public Events 合成；异常自动降级至 `FALLBACK_REPOS` |
| `/api/github/readme` | `GET` | `next: { revalidate: 120 }` | 参数 `?repo=<name>`（严格正则 `^[A-Za-z0-9_.-]+$` 防路径注入），获取并 Base64 解码 README（截断至 14,000 字符） |
| `/api/chat` | `POST` | 可信 IP + Redis 分布式滑动窗口（默认 12 次/分钟）+ 高危冷却（15 分钟），超限返回 `429` | 传入 `stream: true` 时以 SSE 返回 `delta` 和含 `turnSig` 的 `done`。默认仍返回 JSON。执行 5-Tier 安全护盾与混合记忆漏斗：校验 `verifyChatTurn` 签名历史 → Tier 0 反混淆审核 → Tier 1 本地知识库 → Tier 2 Redis Q&A 缓存（触发 `after()` 热扩写）→ Tier 3 云端大模型 + Top-4 RAG → Tier 4 本地兜底。返回 `{ reply, engine, model, turnSig, matchScore?, ragCount?, moderationCategory? }` |
| `/api/contact` | `POST` | 可信 IP + Redis 滑动窗口（5 次 / 5 分钟），超限返回 `429`；关闭表单返回 `503` | 请求体 `{ name, contact, topic, message }`；开启 `contactModerationEnabled` 时执行安全过滤；生成 `MSG-<base36>` 回执并并行写入存储与双通道通知（Webhook + Resend 邮件）；**生产环境强校验**：持久化与通知同时失败返回 `503` |
| `/api/lyrics` | `GET` | 服务端 12 小时内存缓存 | 返回 `{ ok, source, rawLrc, autoTrimStartSec: 10, extraShiftSec, maxDurationSec: 215.453 }` |
| `/api/health` | `GET` | `Cache-Control: no-store` | 5 秒超时全链路探测（PostgreSQL/Redis 连通性、Auth 配置与 AI 状态），健康返回 `200`，降级返回 `503` |
| `/api/telemetry` | `POST` / `GET` | 写入每 IP 每分钟 60 次，读取需登录 | 按日聚合 PV、400/900/1400/2000 米触达、项目点击、对话与来信，不存原始 IP |
| `/api/client-error` | `POST` | 生产同源，8 KiB，每 IP 每分钟 10 次 | 接收前端 `error.tsx` / `global-error.tsx` 异常，生成 `traceId` 并调用 `reportServerError` 记录结构化日志与转发 Sentry Envelope |
| `/api/schedules/organize-kb` | `POST` | `@vercel/schedules` `handleSchedule` 校验，`maxDuration = 60` | 每日 `03:00 (Asia/Shanghai)` 并行执行：① 增量知识库整理、② `purgeExpiredTrash(30)` 清理超 30 天回收站、③ 周日自动发送脱敏全量备份邮件 |
| `/api/schedules/health-watch` | `POST` | `@vercel/schedules` `handleSchedule` 校验，`maxDuration = 30` | 每 20 分钟（`*/20 * * * *`）执行 `runHealthWatchCycle()`：连续 2 次故障告警防抖、恢复自动通知、每日 `09:00` 简报推送 |

### 9.2 后台管理接口（18 个，按 RBAC `owner` / `readonly` 与 Step-Up `428` 保护）

> **权限模型** — 除登录、找回、设备兑换与更新源等专用路径外，后台接口需管理员会话。业务写操作要求 owner，敏感操作还需五分钟内二次验证。

| 路径 | 方法 | 核心功能与权限边界 |
| :--- | :--- | :--- |
| `/api/admin/auth` | `GET` / `POST` / `DELETE` | `GET`：返回 `{ authenticated, role, configured, usingDevDefault, isAppClient, totpEnabled, recovery? }`；`POST`：支持 `{ password, totpCode, rememberDevice }`，校验 `owner`/`readonly` 与 TOTP 2FA，签发 **12 小时**（或勾选记住设备且开启 TOTP 时 **30 天**）`HttpOnly` Cookie；`DELETE`：清空会话与 Reauth Cookie |
| `/api/admin/auth/reauth` | `GET` / `POST` | **5 分钟 Step-Up 二次验证**：`GET` 查询是否已二次验证；`POST` 校验 TOTP/恢复码（已开 2FA）或管理员密码，签发 `caelsen_admin_reauth` Cookie |
| `/api/admin/auth/password` | `GET` / `PUT` / `POST` | **安全中心 `[428 Reauth]`**：`PUT` 支持 `change_password`、`setup_totp`、`verify_enable_totp`、`disable_totp`、`set_readonly_password`、`clear_readonly_password`、`update_recovery`、`confirm_recovery_key`；`POST`（App-Only）支持 `request_otp`、`reset_with_otp`、`reset_with_recovery_key` |
| `/api/admin/audit` | `GET` | 分页查询管理员审计日志（`?page=&pageSize=&action=`），每条自动计算 `reversible`（是否支持一键撤销） |
| `/api/admin/audit/revert` | `POST` | `owner` 专用：按 `auditId` 执行 `revertAuditLogEntry()` 还原 11 类历史操作，并追加 `audit.revert` 链式审计 |
| `/api/admin/backup` | `GET` / `POST` | owner 下载或预检 1.0 版备份。默认 `dryRun: true`。实际恢复要求 5 分钟内二次验证，写入文案覆盖、知识库、问答缓存并记录审计。留言仅预览数量 |
| `/api/admin/bootstrap` | `GET` | 聚合返回存储诊断、鉴权与角色状态（`role`/`totpEnabled`）、统计指标、分页留言/日志、知识库、Q&A 缓存、脱敏配置、回收站计数 `trashCount`、巡检状态 `healthWatch`、备份状态 `backupState` 及文案历史摘要 |
| `/api/admin/content` | `PUT` / `DELETE` | `owner` 专用：校验深度合并全站 `SiteContent`，保存后自动生成文案版本快照、记录审计并失效首页缓存 |
| `/api/admin/content/versions` | `GET` / `POST` | `GET`：拉取近 20 版文案历史与草稿状态；`POST` 支持 `save_draft`（生成 15 分钟 `/preview?token=...`）、`publish_draft`（草稿上线）与 `rollback`（回滚指定历史版本） |
| `/api/admin/trash` | `GET` / `POST` / `DELETE` | **30 天软删除回收站**：`GET` 列出已软删的留言/KB/缓存；`POST` 批量恢复；`DELETE` 彻底清除指定条目或清空全部（`all: true` 受 **`[428 Reauth]`** 保护） |
| `/api/admin/ai` | `PUT` / `POST` / `DELETE` | `PUT`（**`[428 Reauth]`**）：保存云端 AI 配置（支持 `providerKeysEncrypted` 按服务商独立加密保存密钥、`customBaseUrl`/`customModel`）并记录审计；`POST`：`action: "models"` 自动拉取 `GET {baseUrl}/models` 模型列表（兼容 Anthropic 认证头、过滤非对话模型并内置官方回退）、`action: "test"` 连通测试、`action: "translate"` 一键中英互译；`DELETE`：清空 AI 对话日志 |
| `/api/admin/knowledge` | `GET` / `PATCH` / `PUT` / `POST` / `DELETE` | `PATCH` 单条保存，版本冲突返回 409，`unanswered-radar` 聚合盲区。`GET`/`PUT`：拉取与保存知识库（删除条目自动进入 30 天回收站）；`POST` 支持 11 种 `action`（`promote`、`test-match`、`reset-kb`、`ai-generate`、`ai-expand-cache`、`ai-promote`、`save-cache-alts`、`organizer-*`）；`DELETE`：软删除单条或清空缓存 |
| `/api/admin/messages` | `GET` / `PATCH` / `POST` / `DELETE` | `POST` 支持 `draft-reply` 和 `reply`。Resend 成功后保存线程并标为已回复。`GET`：支持 `?page=&pageSize=&status=&q=` 服务端分页搜索；`PATCH`：更新单条状态/星标/备注；`POST`：`action: "batch"` 批量标已读/星标/软删除；`DELETE`：软删除进回收站并记录可撤销审计 |
| `/api/admin/ops` | `PUT` / `POST` | `PUT`（**`[428 Reauth]`**）：保存加密 Token/Webhook、安全审核开关与敏感词、**邮件通知开关 `emailNotificationsEnabled`** 等；`POST`：支持测试双通道推送或手动触发巡检简报 |
| `/api/admin/device-pair` | `GET` / `POST` | owner 生成两分钟一次性配对链接。公开兑换限每 IP 每五分钟 10 次。设备令牌不能替代管理员登录 |
| `/api/admin/device-gate` | `GET` | **Stealth 404 门禁兑换与 App 健康探针**：`?app_key=...&probe=1` 返回 `{ ok: true }`；`?app_key=...` 签发 30 天 App Cookie；`?invite=...` 核销浏览器邀请码；其余返回高仿 Next.js 404 |
| `/api/admin/web-access` | `GET` / `PUT` / `POST` / `DELETE` | **网页隐身门禁治理**（写操作限 App + `owner` 权限，`PUT` 开关受 **`[428 Reauth]`** 保护）：管理门禁开关、5 分钟一次性设备邀请链接与授权设备撤销 |
| `/api/admin/app-update` | `GET` | **4 平台更新清单与私有 Release 代理**（需客户端 App 或有效 `feedToken`）：支持 `format=full` / `format=tauri` / `format=altstore` 与 `?download=<asset>&token=<feedToken>` 预签名 S3 302 重定向 |

---

## 10. 安全体系、RBAC/TOTP 鉴权与三模持久化架构

### 10.1 密码学原语与 RFC 6238 TOTP 2FA（`crypto.ts` · `totp.ts` · `auth-store.ts`）
- **域分离密钥派生与静态密钥加密**：
  - `crypto.ts` 种子优先级：`ADMIN_SESSION_SECRET` → `ADMIN_PASSWORD` → 本地开发态占位密钥；`web-access.ts` 优先读取 `BRIDGE_APP_KEY`；
  - 后台所有第三方凭据（LLM Key、GitHub Token、Webhook URL、Resend Key、TOTP Secret）统一使用 **AES-256-GCM** 加密存储（`enc:v1:<iv>.<tag>.<cipher>`），返回前端经 `maskSecret()` 脱敏。
- **5 组域分离 HMAC-SHA256 签名令牌**：
  - `admin-session`（含 `role` 与 `ver: sessionVersion`）、`admin-reauth-v1`（5 分钟二次验证）、`chat-turn-v1`（24 小时 AI 对话轮次防伪签名 `signChatTurn`/`verifyChatTurn`）、`content-preview-v1`（15 分钟草稿预览令牌）、以及门禁令牌域（`bridge-app-session` / `web-device-pass` / `bridge-update-feed`）。
- **动态密码与 OTP 的 `scrypt` 哈希**：16 字节随机盐 + `crypto.scryptSync(..., 64)`，格式为 `scrypt:v1:<salt_b64url>:<hash_b64url>`，全程常量时间比对。
- **零依赖 RFC 6238 TOTP 双因素认证（`src/lib/server/totp.ts`）**：
  - `generateTotpSecret()` 生成 20 字节 Base32 密钥并构造标准 `otpauth://totp/...` URI 供认证器 App 扫码；
  - `verifyTotpCode()` 基于 `HMAC-SHA1`、30 秒步长、`±1` 时间窗口执行常量时间校验；
  - `generateRecoveryCodes()` 生成 8 组 `XXXXX-XXXXX` 一次性恢复码，仅存储 SHA-256 摘要，消费后即刻核销。

### 10.2 Stealth 404 门禁、可信 IP 提取与 HTTP 安全头（`proxy.ts` · `client-ip.ts` · `next.config.ts`）
- **Stealth 404 隐身门禁**：当生产环境配置 `BRIDGE_APP_KEY` 后，未持 `caelsen_bridge_app` / `x-bridge-app-key` 或 `caelsen_device_pass` 的公网浏览器访问 `/admin` 或 `/api/admin/*` 一律返回高仿 Next.js 404；浏览器邀请码 5 分钟有效（24 字节随机码，设备白名单上限 50 台，支持 1/7/30/90/365 天有效期）。
- **防伪造可信 IP 提取（`getTrustedClientIp`）**：生产环境仅信任平台注入头（`x-vercel-forwarded-for` → `cf-connecting-ip` → `x-real-ip`）并通过 `node:net` `isIP()` 校验，彻底阻止攻击者伪造 `x-forwarded-for` 绕过限流。
- **全站 6 项 HTTP 安全响应头**：`next.config.ts` 为 `/:path*` 下发 `HSTS`、`X-Content-Type-Options: nosniff`、`Referrer-Policy`、`X-Frame-Options: SAMEORIGIN`、`Permissions-Policy` 及动态拼接 `NEXT_PUBLIC_MEDIA_BASE_URL` 的 `Content-Security-Policy`。

### 10.3 RBAC 双角色、分层会话、Step-Up 二次验证与找回体系（`auth.ts` · `auth-store.ts`）
- **双角色访问控制（`AdminRole = "owner" | "readonly"`）**：
  - `owner` 拥有全部读写与运维权限；
  - 配置只读密码（动态 `scrypt` 哈希或 `ADMIN_READONLY_PASSWORD`）后，运维访客可使用 `readonly` 身份登录查看总览/日志/配置，执行任何修改请求时 `requireAdmin(req, { role: "owner" })` 直接拦截返回 `403` 并写入 `rbac.denied` 审计日志。
- **分层会话生命周期**：默认会话 TTL 为 **12 小时**；仅当启用 TOTP 2FA 且登录时勾选「记住设备」时，延长至 **30 天**；变更主密码自动递增 `sessionVersion` 令全网旧会话立即失效。
- **5 分钟 Step-Up 二次验证（`428`）**：对改密/2FA 变更、开关隐身门禁、清空回收站、更新敏感 AI/Ops 配置这 5 类高危操作强制执行 `requireRecentReauth()`，未验证返回 `428`（`requireReauth: true`），前端 `ReauthProvider` 自动弹窗验证后无缝重放原请求。
- **App-Only 密码找回**：仅限在 Deep Bridge 客户端发起 6 位 OTP（60s 冷却、5 分钟过期，Resend 邮件 + Webhook 双通道投递）或 `ADMIN_RECOVERY_KEY` 紧急恢复重置。

### 10.4 分布式限流与安全冷却引擎（`src/lib/server/rate-limit.ts`）
- 基于 Upstash Redis Pipeline 执行原子 `INCR + PEXPIRE NX + PTTL` 固定时间槽位计数（Key 前缀 `caelsen:rl:*`），支持后台登录/二次验证（8 次/10 分钟）、AI 对话（可调 `1~120` 次/分钟）与访客留言（5 次/5 分钟）；
- Tier-0 高危连续 3 次拦截触发 `caelsen:modstrike:*` 与 `caelsen:modcool:*` 15 分钟全集群冷却；无 Redis 时自动退化为进程内限流映射（超 500 键自动淘汰防泄漏）。

### 10.5 三模持久化架构、PostgreSQL 表结构与自动迁移（`db/` + `storage/`）
系统按 **`PostgreSQL (DATABASE_URL)` → `Upstash Redis` → `本地 .local-bridge-store.json`（`AsyncMutex` + 临时文件 `rename` 原子写，支持 `PORTFOLIO_LOCAL_STORE_PATH` 覆盖）** 三级优先级无缝运转，由 `src/lib/server/storage/` 下的 8 个模块化 Repo 统一封装：

1. **PostgreSQL 9 张核心表（`src/lib/server/db/schema.ts` & `client.ts`）**：
   - `messages`、`chat_logs`、`kb_entries`、`qa_cache`、`audit_logs`、`kv_configs`、`content_versions`、`message_replies`、`site_analytics_daily`；
   - 首次连接调用 `ensurePgSchema()` 探测表与列。结构就绪时跳过 DDL，否则执行初始化及旧数据迁移。增量 SQL 只维护在 `drizzle/0002_golden_upgrade.sql`，历史迁移保持不变。连接池上限 5，连接超时 8 秒。
2. **Upstash Redis 原子数据结构与 Key 治理**：
   - 留言采用 Hash + ZSET（`messages:map` / `messages:idx` / `messages:trash_idx`）、对话与审计日志采用 List（`chat_logs:list` / `audit_logs`）、统计采用 Hash 原子自增（`stats:hash`），彻底消除读-改-写并发覆盖丢数据风险；
   - 完整覆盖配置、知识库、缓存、整理器（30 条日志 + 3 份快照）、近 20 版文案历史与草稿、巡检状态（`health_watch_state`）、备份状态（`backup_state`）、动态鉴权（`auth_state`）与隐身门禁（`web_access`）。
3. **30 天软删除回收站与审计一键还原（`trash-repo.ts` · `audit.ts` · `audit-revert.ts`）**：
   - 留言、知识库条目与 Q&A 缓存删除后默认进入 `deletedAt` 软删除状态保留 **30 天**（支持恢复或彻底清除，到期由定时任务自动 `purgeExpiredTrash(30)`）；
   - `recordAdminAudit()` 记录每次操作者角色、可信 IP、前后快照（`beforeJson` / `afterJson`）；`revertAuditLogEntry()` 支持对 **`content.{update,reset,publish_draft,rollback}`、`knowledge.{save,reset}`、`messages.{update,delete}`、`ai.config_update`、`ops.update`、`web_access.toggle_gate`** 共 **11 类操作**一键回滚。

### 10.6 每周自动全量备份与双通道通知编排（`backup-service.ts` · `notifier.ts` · `webhook.ts`）
- **每周自动全量备份**：每周日随定时任务自动执行 `runWeeklyBackupJob()`（按 `Asia/Shanghai` ISO 周去重），导出含文案版本、知识库、缓存、留言、审计日志的脱敏 JSON（**不含任何密钥或密码**），通过 Resend 邮件作为附件自动投递；也可在 `/admin` 随时手动下载。
- **双通道统一通知（`deliverOpsNotification`）**：并发投递 **Webhook（6 平台：飞书/Discord/Bark/Server酱/PushPlus/Generic）** 与 **Resend HTML 邮件**，服务于访客留言、健康告警/恢复、09:00 每日简报及测试推送。

---

## 11. Deep Bridge 后台管理系统 (`/admin`)

Web 后台切换标签与离开页面时检查未保存编辑。来信搜索下沉服务端，站内回信与系统告警支持**个人邮箱 SMTP（`nodemailer`，无需购买独立域名）与 Resend 双通道**自动切换（受 `url-guard.ts` SSRF 防护）。每日整理任务清除 PostgreSQL 超过 180 天的聊天和审计日志。

`/admin` 配置了 `robots: { index: false, follow: false }` 与独立深海舰桥图标，采用 **Deep-Ocean Apple Weather iOS 27 单色深海美学 + WebGL2 45° 镜面高光 Liquid Glass** 视觉体系与精简 **5-Tab 控制台架构**（`overview` / `messages` / `knowledge` / `content` / `settings`）：
- **企业级全局交互与外观基建（`AdminBridgeApp.tsx`）**：
  - **统一单顶栏与克制胶囊 Toast**：收拢状态指示、角色标识、刷新、⌘K 与回收站入口至单层顶部栏，反馈提示统一采用顶部克制深海胶囊 Toast；
  - **`AdminAppearanceContext` + `AppearancePanel`**：支持实时切换 **Clear（`< 50` 极清透）** 与 **Tinted（`>= 50` 深海着墨）** 两种液态玻璃模式及 `0–100` 通透度滑块，实时写入 CSS 变量并持久化至 `localStorage["caelsen:admin:glass-mode"]` 与 `localStorage["caelsen:admin:glass-intensity"]`；
  - **`MobileLiquidDock.tsx`（iOS 26/27 滑动水滴底栏）**：移动端（`< 1024px` 锁定视口防橡皮筋穿透）底部采用基于 WebGL2 Liquid Glass 封装的 5-Tab 滑动水滴悬浮胶囊底栏，切换时呈液态滑块过渡；
  - **`AdminActionMenu.tsx`**：深海单色液态玻璃下拉操作菜单，统一替换 `MessagesTab`、`KnowledgeTab`、`ContentCmsTab` 中的旧版浅色浮层；
  - **`ReauthProvider` + `ReauthModal`**：透明拦截所有 HTTP `428`（`requireReauth: true`）响应，弹出 5 分钟 Step-Up 二次验证弹窗（已开 2FA 验 TOTP/恢复码，否则验密码），验证通过后自动重放原请求；
  - **`AdminCommandPalette`（`⌘K` / `Ctrl+K`）**：全局模糊搜索面板，支持一键切换 5 个 Tab、直达特定留言或知识库条目、刷新数据与跳转审计日志；
  - **`TrashModal` & `ConfirmDialog`**：30 天软删除回收站弹窗（按留言/KB/缓存分类恢复或彻底清除）与深海玻璃应用内确认弹窗；
  - **URL 查询参数同步与只读标识**：`window.history.replaceState` 实时同步 `?tab=...` 方便书签与刷新直达；`readonly` 角色登录后顶部显示只读模式标识；加载中呈现 `AdminWorkspaceSkeleton` 骨架屏，失败时展示带重试的 `AdminLoadErrorCard`；`AdminLoginGate.tsx` 支持 TOTP 输入、记住设备（30 天）与客户端专属忘记密码双通道重置。

包含 **5 大核心标签页**：

1. **01 舰桥总览（`OverviewTab`）**：
   - 实时三模存储诊断横幅（`PostgreSQL` / `Upstash Redis` / `local-file`）与快捷操作入口（回收站计数、备份状态、健康巡检状态）；
   - 4 项核心 KPI 卡片（未读来信、AI 分身引擎状态、知识库条目与 0-Token 省流比 `saveRate`、GitHub 同步状态）；
   - **7 日 AI 成本与省流报表**：调用 `computeAiCostReport()` 展示近 7 日总调用、估算云端花费、0-Token 省流比例 `zeroCostRate` 与等效节省金额。
2. **02 深海来信（`MessagesTab`）**：
   - **访客收件箱**：服务端分页搜索（`?page=&status=&q=`）、按全部/未读/星标/已回复筛选、单条/批量操作（批量标已读、星标、软删除至回收站）、私有备注与 **UTF-8 BOM 安全 CSV 导出（`csv-export.ts`）**；
   - **AI 对话审计日志**：区分 `moderation`、`knowledge-base`、`qa-cache`、`cloud`、`local-fallback` 5 种引擎、延迟与一键清空。
3. **03 知识库与缓存（`KnowledgeTab` + `knowledge/`）**：
   - 拆分为 `KbAiDraftModal.tsx`（AI 批量构建）、`KbMatchTesterPanel.tsx`（漏斗模拟匹配器）、`KbOrganizerModal.tsx`（AI 整理器与 3 份快照回滚）、`QaCachePanel.tsx`（缓存同义词扩写/AI 精炼转正）；
   - 支持 12 分类筛选、**规范分类排序（`sortKnowledgeEntriesByCategory`）与 5 分钟最近编辑置顶**、多变体编辑、本机 Ollama 两级严格路由下拉菜单、跨端导出及 30 天软删除。
4. **04 文案 CMS（`ContentCmsTab` + `cms/`）**：
   - 拆分为 `CmsPrimitives.tsx`、`CmsPrimarySections.tsx`、`CmsSecondarySections.tsx`，按 6 个海洋深度分区编辑全站双语文案与数组；
   - 支持 AI 一键翻译、JSON 备份导入导出、**近 20 版历史版本管理与一键回滚**，以及 **15 分钟签名草稿实时预览（`/preview?token=...` + `PreviewBanner`）**。
5. **05 设置中心（`SettingsHubTab`）**：
   - 统一收敛系统级配置与安全运维面板，内置子模块分组切换：
     - **外观与液态玻璃（`AppearancePanel`）**：Clear / Tinted 模式与 0–100 玻璃折射通透度实时调节；
     - **AI 引擎配置（`AiEngineTab`）**：**7 项官方云端预设**（OpenAI / Anthropic / Gemini / DeepSeek / MiniMax / 阿里云百炼 / 自定义，与本机 Ollama 彻底隔离）、按服务商独立加密密钥（`providerKeys`）、实时 `/models` 模型自动发现、**保存前连通性测试门禁（Test-Before-Save Gate）**、KB/RAG/缓存/热扩写开关、阈值滑块（55%~92%）与 System Prompt（受 5 分钟 Step-Up 二次验证保护）；
     - **安全审核与双通道推送（`OpsTab`）**：AI/留言审核独立开关、自定义拦截词表、GitHub Token、Webhook 6 平台与 Resend 邮件通知开关（`emailNotificationsEnabled`）；
     - **审计、备份与巡检**：`AuditLogCard`（审计日志分页、CSV 导出与 11 类操作一键撤销还原）、脱敏全量 JSON 备份下载（`/api/admin/backup`）、每周自动备份与站点健康巡检状态；
     - **端安全与邮件通道**：`WebAccessCard`（Stealth 404 门禁、两分钟一次性配对与设备吊销）、`PasswordSecurityCard`（改密、**TOTP 2FA 绑定/恢复码生成**、只读运维密码设置及个人 SMTP / Resend 双通道配置）。

---

## 12. Deep Bridge 跨端原生客户端（Apple SwiftUI & Tauri v2）与发布更新管线

**Apple Native 是唯一主力原生客户端。** 12.1–12.4 记录归档客户端的维护边界与历史实现，12.5 描述原生苹果端。
1. **Tauri v2（归档）** — 仅保留 P0 安全修补。限制控制台域名、IPC 来源与导出后缀，Android 更新要求可信下载源和 SHA-256。
2. **Apple Native 原生 SwiftUI 客户端（`apps/apple-native/`，Swift 6 Multiplatform）**：面向 iOS 26/27 与 macOS 26/27 深度打造的零 WebView 原生控制台，具备系统级 Liquid Glass 与 100% 控制台功能对等。

### 12.1 四平台启动架构与环境适配（`apps/deep-bridge/src/main.ts`）
- **macOS（多服务器启动台模式，`hasLauncher = true`）**：提供深海玻璃启动台，内置线上正式服与本地开发服预设，支持添加自定义服务器、勾选自动直连、系统托盘菜单快速唤醒及切换服务器（`?launcher=1`）；
- **Windows / Android / iOS（极速直连模式，`hasLauncher = false`）**：启动即刻执行 `check_server_health` 鉴权探针（自动携带内置 `BRIDGE_APP_KEY` 访问 `/api/admin/device-gate?app_key=...&probe=1`），连通后直接跳转 `/api/admin/device-gate?app_key=...` 换取 30 天 `caelsen_bridge_app` Cookie 并无缝进入 `/admin`。

### 12.2 Rust 后端核心命令与安全边界（`src-tauri/src/lib.rs` & `build.rs`）
- **构建期密钥安全注入（`build.rs`）**：支持从环境变量 `BRIDGE_APP_KEY` 或 iOS Xcode 构建专用临时文件 `.bridge-app-key` 读取密钥，在 CI 中开启 `REQUIRE_BRIDGE_APP_KEY=1` 时若密钥缺失直接阻断编译，并在 iOS 归档后通过 `strings` 校验二进制内嵌是否成功。
- **13 个 Rust 原生 `#[tauri::command]`**：
  - 启动与导航：`get_boot_config`、`check_server_health`（错误日志自动脱敏 `***`）、`navigate_to_console`、`open_launcher`、`open_external_url`；
  - 系统能力：`save_text_file`（桌面端写入系统下载目录）、`update_unread_badge`（macOS Dock 角标 + 桌面托盘 Tooltip 实时同步未读来信数）；
  - 本地 AI 代理：`proxy_ollama_request`（严格校验目标主机仅限 `localhost` / `127.0.0.1` / `[::1]` / RFC1918 私网 / Tailscale CGNAT `100.64.0.0/10` / `.local` 且路径仅限 `/api/*` 与 `/v1/*`，使用 `no_proxy()` 直连绕过系统代理与 HTTPS 混合内容限制）；
  - 更新与清理：`get_cleanup_report`、`cleanup_update_cache`、`check_desktop_update`、`install_desktop_update`、`download_android_update`。
- **WebView 注入脚本与导航白名单**：
  - `build_initialization_script` 向页面注入 `window.__DEEP_BRIDGE_APP__` 元数据、透明劫持指向本地 Ollama 的 `window.fetch`、拦截非 `/admin` 站外/主站链接交由系统浏览器打开，并在 macOS 兼容注入兜底返回启动台按钮；
  - 历史阶段 Web 前端曾通过 `bridge-native.ts` 对接 Tauri 桥接；Phase 4 清理后已彻底移除 Web/API 侧 Tauri 残留，Web 导出由 `src/lib/client/web-export.ts` 独立负责。

### 12.3 私有仓库 4 平台无线更新与零残留清理体系
- **零 PAT 泄漏的私有 Release 代理（`/api/admin/app-update`）**：服务端使用 `githubToken` 拉取 GitHub Latest Release，生成带 `feedToken` 的代理链接，客户端请求下载时服务端向 GitHub API 发起不跟随重定向请求，将返回的 **预签名 S3 临时下载地址** 以 `302` 返回客户端直连拉取。
- **四端更新机制**：
  - **macOS / Windows**：集成 `tauri-plugin-updater` + Minisign 公钥验签，携带 `x-bridge-app-key` 请求 `?format=tauri`，通过 `deep-bridge:update-progress` 自定义事件推送下载进度并自动重启覆盖安装；
  - **Android**：`scripts/patch-android-updater.mjs` 在 `tauri android init` 后自动注入 `REQUEST_INSTALL_PACKAGES` 权限、严格限定 `cacheDir/updates/` 的 `FileProvider` 以及 Kotlin `MainActivity` 原生安装桥（`__DEEP_BRIDGE_ANDROID__.installApk` 含规范化路径穿越校验）；Rust 侧 `download_android_update` 强制校验官方 HTTPS 域名白名单并计算流式 SHA-256 摘要；
  - **iOS**：服务端输出带 `feedToken` 的 SideStore / AltStore v2 Source JSON（`?format=altstore&token=...`），支持无线订阅与 IPA 代理更新。
- **零残留自动清理（`run_cleanup`）**：对比 `app_data_dir/last_version.txt` 识别版本升级，每次启动与更新安装前自动清空 `app_cache_dir/updates/` 与桌面临时安装目录；检测到跨版本升级时额外清理旧版 WebView 缓存目录并生成 `CleanupReport` 展示在后台。

### 12.4 GitHub Actions 四端自动化 CI/CD（`.github/workflows/build-deep-bridge-app.yml`）
- 仅在手动触发 `workflow_dispatch` 时运行下列构建，推送标签不会触发。
  1. `build-macos`（`macos-latest`）：编译 `aarch64-apple-darwin` `.dmg` 与 `.app.tar.gz` + `.sig` 签名包；
  2. `build-windows`（`windows-latest`）：编译 NSIS `.exe`（含 `.sig`）与 `.msi`；
  3. `build-android`（`ubuntu-latest`）：安装 Android SDK 35 / NDK 27.2，执行图标替换与 `patch-android-updater.mjs` 补丁，使用持久化 Keystore 完成 `zipalign` 与 `apksigner` 签名验证；
  4. `build-ios`（`macos-latest`）：写入临时 `.bridge-app-key` 并执行 `tauri ios build --no-sign --archive-only`，验证二进制内嵌后打包 `Deep-Bridge-iOS-unsigned.ipa`。
- 聚合 `release` Job 自动计算各端安装包 SHA-256 与文件大小，生成 `latest.json` 与 `altstore-source.json` 并发布至 GitHub Release。

### 12.5 Apple Native 原生 SwiftUI 客户端（`apps/apple-native/` · iOS 18+ / macOS 15+，26/27 原生玻璃）
主力控制台基于 Swift 6 和 SwiftUI（20 个 Swift 源文件 / ~17.4K 行，含 13 项 `DeepBridgeTests` 契约单测），最低系统为 iOS 18 / macOS 15。详见 [原生端操作与验证](../blueprints/apple-native/README.md)。
- **配对、锁屏生物识别与加密快照** — 两分钟一次性扫码配对码换取可吊销设备令牌。启用生物锁后先解锁再拉取 bootstrap，且仅在系统锁屏后触发重新锁定（避免日常切换 App 误弹）。网络不可达时可读取绑定 `serverBaseURL` 的 AES-GCM 离线快照，退出登录即清除缓存；支持前台/切 Tab/60s 智能静默自动同步。
- **3 级 Apple HIG 设置层级与原生交互（`DeepOceanTheme.swift` + `SettingsView.swift`）**：
  - 在 iOS 26/27 & macOS 26/27 SDK 下直接调用系统原生 `.glassEffect()`、单层 `.glassProminent` 顶部保存按钮、悬浮 Liquid Glass 保存条（支持 `⌘S` 与未保存编辑拦截）、iPhone 底部悬浮液态玻璃 `TabView`、macOS 透明侧栏 `NavigationSplitView` 与 `MenuBarExtra` 菜单栏常驻；
  - 设置中心按 3 级 Apple System Settings 层级重构，统一平静 Apple Native HIG 排版、原生 Apple/Win11 设备图标、统一系统红滑动删除确认弹窗与 **Swift Charts** 7 日 AI 对话/省流柱状图。
- **零配置局域网 Ollama 自动发现（`LocalOllamaClient.swift`）**：
  - 内置绕过系统代理的并行子网扫描器、反向 DNS 主机识别与一键连接设备卡片，控制台所有知识库 AI 任务默认走 Ollama-first 防呆策略并在离线时透明回退云端，与线上公开站云端 AI 配置彻底物理隔离。
- **五个业务模块与 Apple Mail 直回**
  - `OverviewView`（KPI + Swift Charts + 14 日访客盲区雷达）、`MessagesView`（Apple Mail 风格站内直回 UI + 收件箱批量/分页/AI 日志）、`KnowledgeView` + `KnowledgeAiSheets`（规范分类排序 + 5 分钟最近编辑置顶 + 3-Tab AI 整理器 + Deep-Link 聚焦）、`ContentCmsView`（双语分区 CMS + 历史回滚与草稿预览）、`SettingsView` + `AuditBackupView` + `PasswordSecurityView` + `TrashSheetView`（含 7 项官方云端预设、多自定义 AI 配置档、个人 SMTP/Resend 双通道与备份 Dry-Run/恢复）。

---

## 13. 视觉设计系统、前端 Token 化与性能优化

### 13.1 CSS 样式分层与设计 Token 系统
- `src/app/ocean-tokens.css`（**前端语义化设计 Token 体系**，由 `layout.tsx` 直接导入）：
  - **文本对比度层级（`>= 4.5:1`）**：定义 `--text-primary`、`--text-secondary`、`--text-meta`、`--text-disabled` 与圆角/阴影/动效曲线变量（`--ease-out-expo`、`--ease-cinema`）；
  - **局部径向文字遮罩（`.text-scrim`）**与 **双层标题阴影（`.ocean-heading-shadow`）**：在不开启全屏模糊的前提下确保透光浅水区文本可读性，配合 `.prose-measure` 控制最佳阅读行宽；
  - **统一语义控件与安全留白**：`section[id]` 绑定 `scroll-margin-top` 防固定顶栏遮挡；提供轻量扁平标签 `.ocean-chip` / `.ocean-chip--key`、纯 GPU 骨架屏 `.ocean-shimmer`、3 点打字指示器 `.ocean-typing-dot`、HUD 空闲淡隐 `.ocean-hud-cluster[data-idle="true"]` 与全局 `:focus-visible` 焦点环（`--ring-focus`）。
- `src/app/globals.css`：
  - Tailwind v4 `@theme inline` 映射三套字体变量与核心海洋色彩；玻璃态工具类（`.ocean-glass`、`.ocean-glass-strong`）在移动端（`< 768px` 或触控设备）自动降级为高质感不透明深海渐变，消除多通道毛玻璃合成掉帧；
  - **Deep-Ocean Apple Weather iOS 27 单色美学与 45° 镜面高光 Liquid Glass 光学表面系统**：`.admin-locked` / `.admin-app-shell` 与 `.ios-liquid-*` 类作用域严格隔离于 `/admin`，配合 `AdminAppearanceContext` 的 Clear/Tinted 动态变量与 45° 镜面折射高光边线，不影响首页 `/` 性能。
- `src/components/liquid-glass/`（**WebGL2 物理级液态玻璃组件库**）：基于 `@ui-sdk/core` 与 `@ui-sdk/react` 封装的统一 WebGL2 折射引擎（`engine.ts`、`glass-layer.tsx`、`glass-wave-model.ts`、`glass-wave-renderer.ts`）与精简后的核心活跃控件（`glass-button`、`glass-action-button`、`glass-tabs`、`glass-slide-to-confirm`、`glass-card`、`glass-dialog`、`glass-lens`、`glass-search` 及 `controls/{Checkbox,Switch,RangeSlider,Icon}`），已清理 12 个未使用死组件，为联系表单 `SlideCommit` 与后台关键交互提供真实折射光学质感。
- `src/app/ocean-bubbles.css` & `CircularCarousel.css`：组件级作用域 CSS，全面适配 `@media (prefers-reduced-motion: reduce)`（旧版 `SlideCommit.css` 已随 WebGL2 升级清理）。

### 13.2 关键性能工程实践
- **全端 Retina 清晰度与动态内存回收**：Canvas 全端统一 `maxDpr = 2`（`imageSmoothingQuality = "high"`）；移动端在序列抽帧采用 24 关键帧采样（`<90 MB RAM` 上限）并通过 `evictInterior()` 回收离屏跑道的中间帧，兼顾 4K 观感与移动设备防闪退。
- **事件驱动、静止零空转 rAF**：`OceanWorldStage`（移动端）、`HeroSkySection`（仅折射激活时运行水波）、`OceanTransitionRunway`、`OceanDepthGauge` 与 `OceanHud` 全部通过 `subscribeScrollMetrics()` 事件驱动更新，页面静止时 CPU/GPU 几乎零唤醒。
- **iOS Safari 文字重影修复**：全站内容区块（`ShallowStorySection`、`CoralProjectsSection`、`ReefLabSection`、`SeabedSanctuarySection`）将文字阴影从会触发 iOS 光栅重影的 `drop-shadow(...)` 滤镜统一替换为原生 CSS `[text-shadow:...]`。
- **GPU 合成层与零形变交接**：仅对 `opacity`、`transform`、`clip-path`、`filter` 做动画；4 个 4K HEVC/2K H.264 循环视频层采用无偏移静止铺满策略，确保与共享 Canvas 交接误差为 `0.0px`。
- **分阶段资源与视频调度**：后两段序列按跑道接近阈值触发懒加载（移动端进一步延后至 `0.85`/`0.75`）；非活跃视频 `preload="none"` + `visibility: hidden` + 自动 `pause()`，且 `/cinema/:path*` 下发 1 年不可变缓存头。
- **响应式防遮挡设计**：右侧精密深度标尺（`OceanDepthGauge`）仅在 `xl`（`>= 1280px`）显示，且各内容区块设置 `xl:pr-44` 留白，彻底杜绝窄屏或平板内容与悬浮 HUD 重叠。

---

## 14. 可观测性、健康巡检、自动化测试与 CI/CD 质量门禁

### 14.1 结构化日志与敏感字段脱敏（`src/lib/server/logger.ts`）
- `logger.{info,warn,error}(module, message, meta)` 输出单行标准 JSON（`{ ts, level, module, message, ... }`），便于 Vercel Logs / 第三方日志平台聚合检索；
- 内置 13 类敏感键名白名单脱敏（`apikey`、`token`、`password`、`secret`、`authorization`、`cookie`、`set-cookie`、`resendapikey`、`githubtoken`、`webhookurl`、`database_url`、`dsn` 等），递归替换为 `[REDACTED]`，超 800 字符自动截断并支持 `createTraceId()` 链路追踪。

### 14.2 零依赖 Sentry Envelope 上报与错误边界（`error-reporter.ts` · `/api/client-error`）
- **服务端上报（`reportServerError`）**：同时写入结构化错误日志，并在配置 `SENTRY_DSN`（或 `NEXT_PUBLIC_SENTRY_DSN`）时直接构造 Sentry Envelope 格式通过原生 `fetch` 3 秒超时上报，无需引入体积庞大的第三方 SDK；
- **全站海洋主题错误边界**：`src/app/error.tsx`、`src/app/global-error.tsx` 与 `src/app/not-found.tsx` 在捕获渲染异常时静默向 `/api/client-error`（每 IP 每分钟上限 10 条）上报并展示 `Trace Digest` 与重试/返回入口。

### 14.3 健康探针与 20 分钟级运维巡检（`health-service.ts` · `health-watch-service.ts`）
- **`GET /api/health`**：5 秒超时检测当前存储模式（`postgres` / `upstash-redis` / `local-file`）真实连通性、Auth 与 AI 就绪状态，健康返回 `200`，异常返回 `503`；
- **`POST /api/schedules/health-watch`（`*/20 * * * *`）**：
  - **告警防抖**：连续 **2 次**健康检查失败才触发 `health-alert` 双通道告警；恢复正常后自动发送 `health-recovery` 通知；
  - **每日简报**：每天 `09:00 (Asia/Shanghai)` 自动汇总近 24 小时对话次数、知识库/缓存省流命中率、新增与未读留言数及存储异常次数，推送不超过 3 行的精简简报。

### 14.4 自动化测试金字塔与 Web CI 门禁（`tests/` · `.github/workflows/web-ci.yml`）
- **Vitest 单元测试与集成测试（20 个套件：13 unit + 7 integration，134 条用例全量覆盖）**：
  - **基础安全与核心算法（Unit）**：`crypto-totp`、`knowledge-moderation`、`chat-commands`、`client-ip-ratelimit`、`llm-payload`（思考模型 Token 保护与缓存防污染）、`proxy-gate`（Stealth 404 门禁）、`batch1-storage-security`、`security-hardening-p5`、`ai-custom-providers-and-logs`、`golden-upgrade`、`p0-reliability`、`p1-efficiency-security`、`p2-observability-backup`；
  - **接口与并发集成（Integration）**：`api-chat`、`api-contact-auth-rbac`、`api-security-p5`、`batch1-security-apis`、`batch2-business-and-schedules`、`batch2-readonly-rbac-matrix`（全接口只读角色 403 矩阵）与 `storage-concurrency`（高并发写不丢失与分页）。
- **Playwright（3 套件 / 8 条 E2E 流程）** — 先运行 `npm run build`，再运行 `npm run test:e2e`。默认启动 `127.0.0.1:11622` 独立临时存储实例，覆盖 `smoke.spec.ts`（首页、SEO、语言、简历、签名对话及刷新恢复、统计、404）、`admin-console.spec.ts`（后台全流程）与 `ocean-motion-guard.spec.ts`（官网核心动效守护）。
- **Web CI** — 依次运行脱敏校验、生产依赖审计、ESLint、`next typegen && tsc --noEmit`、Vitest（20 套件 / 134 用例）、生产构建和 Chromium E2E。覆盖率单独运行 `npm run test:coverage`。
- **Apple CI** — 在 macOS 上运行 `xcodebuild build test`。独立的 `DeepBridgeTests.swift`（13 项契约单测 / 828 行）覆盖错误分类、解码、Ollama JSON 提取、局域网主机识别、服务器地址规范化与跨端接口契约。
- **归档客户端** — `cargo test --locked --manifest-path apps/deep-bridge/src-tauri/Cargo.toml`，依赖真实 Ollama 的测试默认忽略。

---

## 15. 本地开发、环境配置、部署与扩展指南

### 15.1 环境变量与 CI Secrets 配置（参考 `.env.example`）

| 环境变量 | 必填性 | 说明与默认值 |
| :--- | :--- | :--- |
| `ADMIN_PASSWORD` | **生产必填** | `/admin` `owner` 初始登录密码（未初始化动态密码时生效）；本地开发启用内置占位凭据，生产环境未配置将拒绝登录 |
| `ADMIN_READONLY_PASSWORD` | 可选 | 只读运维角色（`readonly`）初始密码，也可在后台安全中心动态设置与清除 |
| `ADMIN_SESSION_SECRET` | **建议生产配置** | 32+ 位随机高熵字符串，用于签发 Session/Reauth/ChatTurn/Preview 令牌及派生 AES-256-GCM 密钥 |
| `DATABASE_URL` | **生产强烈推荐** | PostgreSQL 连接串（Neon / Supabase 等）；配置后自动启用 Drizzle ORM 9 表存储并幂等迁移 Redis 历史数据 |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | **生产推荐** | Upstash Redis REST 凭据（兼容 `KV_REST_API_*`）；支持分布式限流并作为无 Postgres 时的次级存储 |
| `PORTFOLIO_LOCAL_STORE_PATH` | 可选 | 本地 JSON 持久化文件路径覆盖（默认 `.local-bridge-store.json`，集成测试隔离专用） |
| `BRIDGE_APP_KEY` | **启用隐身门禁必填** | Deep Bridge 4 端客户端专属通行密钥；配置后生产环境自动激活 Stealth 404 网页门禁 |
| `BRIDGE_FORCE_GATE` | 可选 | 设为 `1` 时可在本地 `localhost` 调试阶段强制开启 Stealth 404 门禁 |
| `ADMIN_RECOVERY_KEY` | 建议生产配置 | 客户端「忘记密码」紧急恢复密钥（生产环境未配置时禁用恢复密钥重置） |
| `ADMIN_RECOVERY_EMAIL` / `SMTP_*` / `RESEND_*` | 可选 | 管理员收件邮箱及个人 SMTP（`SMTP_HOST/PORT/SECURE/USER/PASS/FROM`，无需独立域名）或 Resend 凭据（用于密码重置 OTP、站内直接回信、高危告警、每日简报与周日全量备份附件） |
| `GITHUB_TOKEN` | 可选 | GitHub PAT（也可在 `/admin` 加密配置；提升限额至 5,000 req/hr、解锁 GraphQL 热力图与私有 Release 更新代理） |
| `LLM_API_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` | 可选 | OpenAI 兼容接口地址（默认 DeepSeek）、API Key 与模型名（均可在 `/admin` 热切换） |
| `CONTACT_WEBHOOK_URL` | 可选 | 留言与 OTP 通知 Webhook 地址（也可在 `/admin` 加密保存） |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | 可选 | 外部媒体 CDN 根路径（设置后自动注入 `CSP` 允许列表并加速 `/cinema/...` 资产） |
| `SENTRY_DSN` | 可选 | Sentry DSN（配置后服务端与 `/api/client-error` 自动直投 Sentry Envelope） |

> **GitHub Actions 四端构建 Secrets**：发布 `bridge-v*` 客户端需在仓库 Secrets 配置 `BRIDGE_APP_KEY`、`TAURI_SIGNING_PRIVATE_KEY`（桌面自动更新 Minisign 私钥）、`ANDROID_KEYSTORE_BASE64`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS`、`ANDROID_KEY_PASSWORD`。

### 15.2 本地开发启动流程

```bash
# 1. 安装 Web 主站依赖并复制环境变量
npm install
cp .env.example .env.local

# 2. 启动主站开发服务器（默认监听 10622 端口）
npm run dev
# 主站首页：http://localhost:10622
# 后台舰桥：http://localhost:10622/admin

# 3. 全量质量门禁（Lint + Typecheck + Vitest 20 套件 / 134 用例 + Build）
npm run check:all
npm run test:e2e            # (可选) Playwright 3 套件 / 8 流程冒烟测试

# 4. 手动数据迁移与脱敏扫描
npm run db:migrate-legacy              # 手动将历史 Redis/本地数据迁移至 PostgreSQL
npx tsx scripts/check-blueprint-privacy.ts # 公开文档/测试隐私与脱敏扫描
```

### 15.3 Vercel 生产部署清单
1. 将仓库导入 Vercel，框架预设自动识别为 **Next.js**。
2. 在 Vercel Marketplace 为项目绑定 **Neon / Supabase PostgreSQL**（注入 `DATABASE_URL`）与 **Upstash Redis**（注入 `UPSTASH_REDIS_REST_*` 用于分布式限流）；首次启动时 `ensurePgSchema()` 将自动建表并幂等迁移历史 Redis 数据。
3. 在 Environment Variables 中配置强密码 `ADMIN_PASSWORD`、`ADMIN_SESSION_SECRET`、`BRIDGE_APP_KEY`、`ADMIN_RECOVERY_KEY`，按需配置 `ADMIN_READONLY_PASSWORD`、`RESEND_API_KEY` 与 `SENTRY_DSN`。
4. 确认 `vercel.json` 中的 `kb-daily-organize`（每日 `03:00`）与 `health-watch`（每 20 分钟）双定时任务已激活。
5. **静态母带瘦身提示**：`public/cinema/raw/`（约 **24 MB** 原始未切帧视频）建议生产部署前移出 `public/` 或通过 `.vercelignore` 排除，或托管至外部 CDN 并配置 `NEXT_PUBLIC_MEDIA_BASE_URL`。
6. 部署完成后请求 `/api/health` 验证返回 `200 healthy`，并通过客户端或授权浏览器登录 `/admin` 绑定 **TOTP 2FA**、测试大模型与双通道告警通知。

### 15.4 媒体资产与知识库替换/扩展规范
- **更换背景音乐**：将音频放至 `public/audio/starboy.m4a`（或 `.mp3`/`.wav`）；若需精准歌词同步，可同目录放置 `starboy.lrc`（如音频未裁剪前 10s，请在 `.lrc` 首行添加 `#trimmed` 或 `[offset:0]` 标记），并在 `/admin` → 「05 设置中心」更新曲名与歌手名。
- **更换双画幅 4K 循环视频与 3 套潜行序列帧**：
  - 按 `public/cinema/landscape/`（16:9，72 帧 `f000..f071.webp` + `*.hevc.mp4` / `*.mp4`）与 `public/cinema/portrait/`（9:16，48 帧 `f000..f047.webp` + `*.hevc.mp4` / `*.mp4`）双目录组织；
  - 静态海报置于 `public/cinema/keyframes/{landscape,portrait}/01-surface..04-abyss.webp`；
  - 若帧数、画幅切换阈值、水线曲线、焦距点或过渡跑道高度调整，需同步更新 `src/lib/oceanDive.ts` 中的 `LANDSCAPE_FRAME_COUNT` / `PORTRAIT_FRAME_COUNT`、`PORTRAIT_ASPECT_THRESHOLD`、`STAGE_FOCAL_POINTS`、`WATERLINE_CURVE` 与 `*_RUNWAY_VH`。
- **同步知识库回代码仓库**：在 `/admin` → 「03 知识库与缓存」编辑满意后，点击导出 `knowledge-base.json` 覆盖 `src/data/knowledge-base.json` 即可固化为默认知识库。
- **新增项目 SVG 原理图**：在 `src/components/ocean/projects/RepoSchematicSvg.tsx` 的 `RepoSchematicSvg` 函数中按仓库名称关键词新增分支即可。

### 15.5 架构演进方向
1. **CSP 策略收紧** — 已启用强制 CSP，后续评估移除脚本 `'unsafe-inline'` 和 `'unsafe-eval'`。
2. **媒体外置** — `scripts/upload-media-s3.ts` 支持 R2/S3。确认存储桶和公网域名后再执行上传与切换，验证前保留本地媒体。
3. **单一数据源**：当前运行态主站与后台完全由 `src/lib/site-content.ts`（`DEFAULT_SITE_CONTENT`）与 CMS 覆盖层驱动（旧版静态快照 `src/config/site.ts` 已彻底清理）；修改默认文案时统一修改 `src/lib/site-content.ts`。
