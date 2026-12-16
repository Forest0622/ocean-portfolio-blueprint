# 视觉与交互设计规范（Design System）

本文档所有 Token、类目与断点均提取自真实样式源码（`src/app/ocean-tokens.css`、`src/app/globals.css`、`src/app/ocean-bubbles.css`、`src/app/layout.tsx`、`src/components/admin/AdminAppearanceContext.tsx`）。海洋舞台底层渲染与性能原理请参阅 [DEVELOPMENT.md](./DEVELOPMENT.md#13-视觉设计系统前端-token-化与性能优化)。

---

## 1. 主题模型与双域严格隔离

- **深海单主题基线**：根文档固定 `<html class="dark">`（`body` 底色 `#06385a`，`viewport.themeColor` 为 `#04253e`），不提供传统白底浅色主题。
- **双样式域隔离（强制红线）**：
  - **公开主站（`/`、`/preview`）**：使用 `globals.css` 海洋层 + `ocean-tokens.css` + `ocean-bubbles.css`，呈现由日落海面（`#7ca2cc`）渐深至深渊（`#021428`）的通透质感。
  - **Deep Bridge 后台（`/admin`）**：所有后台视觉规则严格限定于 `.admin-app-shell` 与 `.admin-locked` 作用域下，采用 **Deep-Ocean Apple Weather iOS 27 单色美学 + Liquid Glass 光学表面**，禁止污染首页 `/` 布局与滚动性能。

---

## 2. 色彩 Token

### 2.1 主站核心海洋色与对比度层级（`globals.css` & `ocean-tokens.css`）

| Token | 真实值 | 职责 |
| :--- | :--- | :--- |
| `--ocean-ink` / `--ocean-ink-soft` | `#0d2948` / `#26486b` | 水上清晰文字与次级深海墨色 |
| `--ocean-deep` / `--ocean-abyss` | `#063859` / `#021428` | 深海主底色与海渊暗底色 |
| `--ocean-aqua` / `--ocean-sun` | `#38bdf8` / `#fef3c7` | 冰蓝强调色 / 日落暖金高亮（如 `.ocean-chip--key`） |
| `--text-primary` / `--text-secondary` | `rgba(240, 249, 255, 0.95)` / `rgba(224, 242, 254, 0.8)` | `>= 4.5:1` 对比度正文与次级文字 |
| `--text-meta` / `--text-disabled` | `rgba(186, 230, 253, 0.74)` / `rgba(186, 230, 253, 0.36)` | 元信息标注与禁用态文字 |
| `--hairline` / `--hairline-hover` | `rgba(186, 230, 253, 0.22)` / `rgba(186, 230, 253, 0.58)` | 细描边默认与悬停态 |

### 2.2 后台单色深海调色板（`.admin-app-shell` — `globals.css`）

| Token | 真实值 | 职责 |
| :--- | :--- | :--- |
| `--admin-bg` / `--admin-sidebar` | `#041220` / `rgba(5, 20, 36, 0.72)` | 控制台深海背景与侧栏底色 |
| `--admin-card-bg` / `-hover` / `-strong` | `rgba(13, 39, 66, 0.44)` / `0.56` / `rgba(10, 33, 56, 0.78)` | 静默内容卡三级不透明度 |
| `--admin-ink` / `-secondary` / `-tertiary` | `#f5faff` / `rgba(208, 230, 250, 0.72)` / `rgba(176, 208, 236, 0.48)` | 后台三级文字对比度 |
| `--admin-accent` | `#7dd3fc` | 唯一单色冰蓝点缀 |
| `--admin-green` / `-orange` / `-red` | `#4ade80` / `#fbbf24` / `#fb7185` | 仅用于健康/告警/危险语义状态 |

---

## 3. 字体层级与可读性规则

- **主站三字体组合**（`src/app/layout.tsx` 通过 `next/font/google` 零 CLS 注入，`@theme inline` 映射）：
  - **正文无衬线（`--font-sans`）**：`Plus_Jakarta_Sans`（`--font-jakarta`，权重 `300–700`）+ 中文系统无衬线回退（`PingFang SC` / `Hiragino Sans GB` / `Microsoft YaHei`）。
  - **杂志展示衬线（`--font-serif` / `.font-editorial`）**：`Playfair_Display`（`--font-playfair`，`400/500/600` 含斜体，启用 `liga` 与 `kern`）。
  - **工程等宽（`--font-mono`）**：`JetBrains_Mono`（`--font-jetbrains`，`400/500/600`），用于深度坐标、终端、代码块与统计数字。
- **后台字体覆盖**：`.admin-app-shell` 使用系统原生无衬线（Apple SF Pro 栈，开启 `tabular-nums` 等宽数字），并将 `.font-editorial` 覆盖为无衬线粗体（`letter-spacing: -0.025em`）；Windows 端（`[data-platform="windows"]`）切换至 `Segoe UI Variable` / `Microsoft YaHei UI`。
- **行宽与阴影规范**：
  - 长段正文须套用 `.prose-measure`（`max-width: 38em`，控制中文 `<= 38` 字 / 英文 `~68ch`）；
  - 亮水区标题统一使用 `.ocean-heading-shadow` 双层原生 `text-shadow`；**主站文字严禁使用 CSS `drop-shadow(...)`**（iOS Safari 会产生光栅重影）。

---

## 4. 圆角、阴影与液态玻璃表面体系

### 4.1 圆角、阴影与安全区 Token（`ocean-tokens.css`）

- **圆角**：`--r-sm: 8px`、`--r-md: 14px`、`--r-lg: 20px`、`--r-full: 999px`（后台 `.ios26-card` 为 `22px`，悬浮音乐面板 `.ocean-bubble-panel` 为 `26px`）。
- **阴影与焦点环**：`--shadow-panel`、`--shadow-cta`、`--ring-focus: 0 0 0 1.5px rgba(186, 230, 253, 0.55), 0 0 12px rgba(125, 211, 252, 0.24)`（全局 `:focus-visible` 仅作用于按钮/链接/滑块等非文本控件，文本输入保留容器自身焦点边线）。
- **固定元素安全区**：`--header-h: 96px`（移动端 `104px`）、`section[id]` 绑定 `scroll-margin-top: calc(var(--header-h) + 24px)`；底部 HUD 安全留白 `--hud-safe: calc(var(--hud-h) + var(--hud-gap) + env(safe-area-inset-bottom))`（`--hud-h: 56px`、`--hud-gap: 16px`），由 `.section-safe-bottom` 消费。

### 4.2 主站海洋表面类

- **局部对比遮罩（`.text-scrim`）**：在文字块后叠加径向暗化层（`--scrim-text`），保证透光浅水区文字可读且不开启全屏模糊。
- **海洋玻璃与标签**：`.ocean-glass`（`blur(18px)`）、`.ocean-glass-strong`（`blur(22px)`）、`.ocean-glass-row`（`blur(14px)`）、轻量扁平芯片 `.ocean-chip` / `.ocean-chip--key`，以及专用于悬浮黑胶与歌词面板的 `.ocean-bubble-pill` / `.ocean-bubble-orb` / `.ocean-bubble-panel`。

### 4.3 后台 2-Layer Liquid Glass 与 Clear/Tinted 双态

- **Layer 1（静默内容层）**：`.ios26-card` 使用 `--admin-card-blur: 24px` 与 `0.5px` 内描边，柔和退后不抢主视觉。
- **Layer 2（悬浮液态玻璃层）**：`.ios26-glass`、`.ios26-glass-btn`、`.ios26-dock-shell`、`.ios26-nav-active`、`.ios26-menu-glass` 统一附加 `135deg` 45° 定向镜面高光伪元素边框（`mask-composite: exclude`）；移动端底栏拖动时激活 `.ios26-dock-lens-active` 光学放大水滴透镜。
- **Clear / Tinted 实时通透度模式（`AdminAppearanceContext.tsx`）**：
  - 由 `0–100` 的 `glassIntensity` 控制（默认 `18` 即 `clear`，`>= 50` 切换为 `data-glass-mode="tinted"` 高对比着墨态），持久化至 `localStorage["caelsen:admin:glass-mode"]` 与 `localStorage["caelsen:admin:glass-intensity"]`；
  - `clear` 默认：`--admin-glass-alpha: 0.24` / `--admin-glass-blur: 30px` / `--admin-glass-sat: 220%`；
  - `tinted` 切换：`--admin-glass-alpha: 0.68` / `--admin-glass-blur: 38px` / `--admin-glass-sat: 165%`。
- **WebGL2 物理折射组件（Web）与原生 `.glassEffect()`（Apple Native）**：
  - Web 端联系表单 `SlideCommit` 与后台关键液态玻璃控件由精简后的 `src/components/liquid-glass/`（`@ui-sdk/react`，已清理 12 个未使用死组件）提供真实 WebGL2 光学折射；
  - 原生苹果端（`apps/apple-native/Sources/Core/DeepOceanTheme.swift`）共享同一套深海单色色板（`#041322` → `#09243F` → `#05182B`、`#7DD3FC` 冰蓝点缀），在 iOS/macOS 26/27 SDK 下直接启用苹果系统原生 `.glassEffect()` 与 `GlassEffectContainer`。

---

## 5. 动效曲线、时长与减弱动态规范

| 类别 | Token / 类名 | 参数 | 用途 |
| :--- | :--- | :--- | :--- |
| 缓动曲线 | `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | 抽屉展开、大元素入场 |
| 缓动曲线 | `--ease-cinema` | `cubic-bezier(0.33, 1, 0.68, 1)` | 海洋过渡与电影级缓动 |
| 缓动曲线 | `--ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | 常规悬停、状态切换、HUD 淡隐 |
| 时长阶梯 | `--dur-instant` / `-fast` / `-base` / `-cinema` | `120ms` / `180ms` / `420ms` / `700ms` | 微反馈 → 控件过渡 → 面板展开 → 场景切换 |
| 典型微动效 | `.ocean-hud-cluster[data-idle="true"]` | `240ms`，`opacity: 0.38`，`scale(0.94)` | 滚动静止后 HUD 自动淡隐（零 rAF） |
| 典型微动效 | `.ios26-glass-btn:active` | `240ms cubic-bezier(0.22, 1.15, 0.36, 1)`，`scale(1.16)` | 后台玻璃圆钮按压弹性膨胀 |
| 循环动画 | `.ocean-shimmer` / `.ocean-typing-dot` / `.animate-bubble-vinyl` / `.animate-bubble-ripple` | `1.4s` / `1.2s` / `9s` / `2.8s` | 骨架流光、打字指示器、黑胶旋转与水泡扩散 |

- **`prefers-reduced-motion: reduce` 强制退化**：关闭上述全部循环动画（`animation: none`），取消 HUD 空闲缩放（仅保留 `120ms linear` 透明度过渡），同时在 JS 侧关闭海洋舞台剧烈位移与逐帧擦洗。

---

## 6. 响应式断点与平台性能边界

| 断点 / 平台条件 | 生效规则 | 设计与性能目的 |
| :--- | :--- | :--- |
| `max-width: 767px` 或 `pointer: coarse` | `.ocean-glass*` 与 `.ocean-bubble-panel` 移除 `backdrop-filter` 改为高不透明度深海渐变；`.ocean-bubble-orb` 模糊降至 `6px`；`--header-h` 增至 `104px`；3D 环幕降为 3 段曲面（`204px` 卡宽）并禁用 Lenis | 避免移动端在全屏视频上叠加多通道毛玻璃导致掉帧 |
| `max-width: 1023px`（`/admin`） | `.admin-locked` 锁定全屏视口防橡皮筋穿透；表单控件强制 `font-size: 16px`；底部启用 `MobileLiquidDock` 5-Tab 滑动水滴栏 | 防止 iOS Safari 聚焦输入框自动放大并贴合原生 App 手感 |
| `min-width: 1280px`（`xl`） | 显示右侧精密深度标尺（`OceanDepthGauge`），内容区设置 `xl:pr-44` 右侧留白 | 杜绝宽屏悬浮标尺遮挡正文与交互卡片 |
| `[data-platform="android"]` | `--admin-card-blur: 10px`、`--admin-glass-blur: 16px`、`--admin-glass-sat: 165%` | 保障中端 Android WebView 稳定 60/120fps |
| `[data-platform="windows"]` | 切换 `Segoe UI Variable` 字体栈并启用 `6px` 细滚动条 | 适配 Windows ClearType 清晰度与桌面滚轮习惯 |
