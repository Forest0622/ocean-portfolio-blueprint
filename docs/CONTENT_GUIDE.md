# 日常内容维护指南（Content Guide）

本文档面向站点日常内容维护（修改个人资料、新增开源作品与原理图、维护 AI 知识库、更换音视频素材）。系统底层架构、缓存失效与 API 实现请参阅 [DEVELOPMENT.md](./DEVELOPMENT.md)，视觉 Token 与动效约束请参阅 [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)。

---

## 1. 内容单一数据源原则

- **线上优先用 CMS，固化回退改源码**：运行态内容由 `src/lib/site-content.ts` 导出的 `DEFAULT_SITE_CONTENT` 作为基线，与 `/admin` 后台保存的覆盖层通过 `mergeSiteContent()` 深度合并输出。
- **版本与预览保障**：通过 `/admin` →「04 文案 CMS」编辑支持 **15 分钟签名草稿预览（`/preview`）** 与 **近 20 版一键回滚**（详见 [DEVELOPMENT.md 第 11 章](./DEVELOPMENT.md#11-deep-bridge-后台管理系统-admin)）。
- **唯一源码真源**：旧版静态快照 `src/config/site.ts` 已彻底清理，日常文案更新请统一操作 `/admin` CMS 或 `src/lib/site-content.ts`。

---

## 2. 核心数据 Schema 对照

### 2.1 全站双语文案（`SiteContent` — `src/lib/site-content.ts`）

所有双语字段均采用 `BilingualText`（`{ zh: string; en: string }`）结构：

| 顶层字段 | 对应页面区块 | 核心子字段与类型 |
| :--- | :--- | :--- |
| `identity` | 品牌身份与元数据 | `englishName`, `chineseName`, `displayName`, `handle`, `role`, `slogan`, `subtitle`, `location` |
| `header` | 顶部公告栏与导航按钮 | `announcement`, `exploreCta` |
| `hero` | `0000M` 海面首屏 | `eyebrow`, `headlineLine1/2`, `line1/2`, `primaryCta`, `secondaryCta`, `secondaryCtaActive` |
| `story` | `0400M` 透光浅域 | `depthLabel`, `heading`, `bio`, `pipelineLabel`, `techStack.{languages, aiAgents, systemsAndHardware}`, `pipelineStages: PipelineStageItem[]`（`step/zhTitle/enTitle/zhDesc/enDesc`） |
| `projects` | `0900M` 开源作品环幕 | `githubUsername`, `githubProfileUrl`, `featuredTopics[]`, `defaultFeaturedNames[]`, `hiddenRepos[]`, `revalidateSeconds` |
| `lab` | `1400M` AI 实验室 | `heading`, `subtitle`, `welcomeMessage`, `quickPrompts: QuickPromptItem[]`（建议保持 4 条） |
| `now` | `1850M` 此刻与业余 | `tracks: NowTrackItem[]`（`id/statusZh/statusEn/zhTitle/enTitle/zhDesc/enDesc`）、`offDutyGames: OffDutyGameItem[]`（`id/title/zhTitle/platform/tag/note`） |
| `contact` | `2000M` 深海联系与页脚 | `heading`, `submitLabel`, `topics: ContactTopicItem[]`（`value/zh/en`）、`footerTagline`, `footerRight` |
| `social` | 社交与数字名片 | `github`, `email`（`address/mailto`）, `wechat`, `bilibili`, `steam` |

> **自动联动行为**：`mergeSiteContent()` 在合并时会自动根据 `social.email.address` 同步 `mailto:`，并根据 `projects.githubUsername` 自动同步 `githubProfileUrl`。

### 2.2 公共运行态开关（`PublicRuntimeMeta` — `src/lib/site-content.ts`）

控制前后台联动的实时开关与媒体元信息：`contactEnabled`、`showOffDuty`、`musicAutoplay`、`musicDefaultVolume`、`musicTrackTitle`、`musicTrackArtist`、`activeModelLabel`（由 `/admin`「05 设置中心」动态覆盖）。

### 2.3 AI 知识库条目（`KnowledgeEntry` — `src/lib/knowledge.ts` / `src/data/knowledge-base.json`）

| 字段 | 必填 | 类型 | 说明 |
| :--- | :---: | :--- | :--- |
| `id` | 是 | `string` | 全局唯一语义 ID（如 `kb-project-xxx`） |
| `category` | 是 | `string` | 必须取自 `KB_CATEGORY_ORDER`（见下方 12 个规范分类） |
| `title` | 是 | `string` | 后台管理识别标题 |
| `questions` | 是 | `string[]` | 典型中英文问法数组，用于精确/语义匹配 |
| `keywords` | 是 | `string[]` | 检索关键词（避免仅写过于宽泛的单个通用技术词） |
| `answerZh` / `answerEn` | 是 | `string` | 中/英文标准回复（严格遵守第三人称分身视角与隐私红线） |
| `variantsZh` / `variantsEn` | 否 | `string[]` | 高频条目多变体回答池，用于会话去重轮换 |
| `repeatReplyZh` / `repeatReplyEn` | 否 | `string` | 同一话题重复追问且变体耗尽时的提示语 |
| `enabled` | 是 | `boolean` | 是否参与 Tier-1 直出与 Tier-3 RAG 召回 |
| `updatedAt` / `deletedAt` | 否 | `string` | ISO 时间戳（分别用于 5 分钟最近编辑置顶与 30 天软删除） |

- **12 个规范分类顺序（`KB_CATEGORY_ORDER`）**：`日常寒暄` → `个人故事` → `AI工作流` → `硬件项目` → `开源工具` → `技术栈` → `装备与审美` → `比赛与规划` → `性格与生活` → `社交与边界` → `联系方式` → `访客精选`。系统自动按此顺序规范排序，详见 [DEVELOPMENT.md 8.4](./DEVELOPMENT.md#84-检索引擎算法与-5-大防劫持护栏srclibknowledgets)。

### 2.4 海洋章节元数据（`OceanChapter` — `src/lib/oceanChapters.ts`）

全站顶部导航（`PRIMARY_NAV_ITEMS`）、右侧深度标尺、`CommandPalette` 与章节 Eyebrow 共享 `OCEAN_CHAPTERS` 7 项元数据（`01 SURFACE 0000M` → `07 SEABED 2000M`），字段包含 `code`、`id`、`target`、`enName`、`zhName`、`depthLabel`、`minRatio`。若增改锚点或深度比例，须同步核对 `src/lib/oceanDive.ts`。

---

## 3. 日常维护分步 Checklist

### 3.1 新增或调整开源作品展示（含 SVG 原理图）

- [ ] **GitHub 侧配置**：在目标仓库补充 `description`、清晰 `README.md`，并打上 `featured` / `portfolio` / `showcase` 任一 Topic；如需无条件优先置顶，将其仓库名加入 `projects.defaultFeaturedNames`（需隐藏则加入 `projects.hiddenRepos`）。
- [ ] **定制工程原理图（可选）**：打开 `src/components/ocean/projects/RepoSchematicSvg.tsx`，在 `RepoSchematicSvg` 函数中按 `lower.includes("<关键词>")` 新增分支（当前已内置 `voice-terminal`、`console-app`、`screen-listen` 及默认通用电路/架构回退图），保持单色/冰蓝 `viewBox="0 0 260 88"` 风格。
- [ ] **新增语言色点（可选）**：若新仓库主语言不在同文件 `LANGUAGE_DOTS` 映射表中，补充对应十六进制色值。
- [ ] **验证**：确认 `/api/github` 返回最新列表，点击 3D 环幕居中卡片检查 README 抽屉排版正常。

### 3.2 修改个人资料、NOW 轨道或页面双语文案

- [ ] **线上热更新**：进入 `/admin` →「04 文案 CMS」修改对应深度分区字段（保持中英文长度大体均衡，避免破坏移动端换行）。
- [ ] **草稿预览**：点击生成 **15 分钟签名预览链接**（`/preview?token=...`），在桌面与移动端检查文字可读性与水线对齐。
- [ ] **正式发布**：点击发布（自动触发缓存失效并记入近 20 版历史，随时可回滚）。
- [ ] **固化至仓库（可选）**：如需将重大改版写入代码默认基线，同步更新 `src/lib/site-content.ts` 中的 `DEFAULT_SITE_CONTENT`（注意遵守公开仓库脱敏规范）。

### 3.3 新增或同步 AI 知识库条目

- [ ] **编辑与验证**：进入 `/admin` →「03 知识库与缓存」，手动新建或使用 AI 批量构建/缓存精炼；保存后该条目将在列表顶部置顶 **5 分钟** 便于连续微调。
- [ ] **漏斗回归测试**：使用后台「匹配测试面板」分别输入中英文自然问法及泛概念干扰句，确认直出阈值（默认 `0.76`）与防劫持表现符合预期。
- [ ] **固化至代码仓**：点击导出 `knowledge-base.json`，覆盖仓库 `src/data/knowledge-base.json`，并运行 `npm test` 验证 `tests/unit/knowledge-moderation.test.ts` 全部通过。

### 3.4 更换背景音乐与同步歌词

- [ ] 将音频文件放置为 `public/audio/starboy.m4a`（也支持自动回退 `.mp3` / `.wav`）。
- [ ] 如需精准同步，在同目录放置 `starboy.lrc`；若音频**未裁剪前 10 秒前奏**，须在 `.lrc` 首行加入 `#trimmed` 或 `[offset:0]` 标记以禁用默认的 `-10s` 自动补偿。
- [ ] 在 `/admin` →「05 设置中心」更新曲名与歌手名（歌词解析管线详见 [DEVELOPMENT.md 第 7 章](./DEVELOPMENT.md#7-双引擎音频与高精度歌词同步系统)）。

### 3.5 替换海洋视频与潜行序列帧

- [ ] 按下表命名规范替换横竖屏文件，确保循环视频首尾无缝（建议无 B-frame 编码以防尾部冻结帧）且对应首帧海报同步更新。
- [ ] 若调整序列帧总帧数、水线曲线或过渡跑道高度，同步更新 `src/lib/oceanDive.ts` 中的 `LANDSCAPE_FRAME_COUNT`、`PORTRAIT_FRAME_COUNT`、`WATERLINE_CURVE` 等常量（详见 [DEVELOPMENT.md 15.4](./DEVELOPMENT.md#154-媒体资产与知识库替换扩展规范)）。

---

## 4. 静态资源命名与存放规范

| 目录路径 | 存放内容 | 命名与规格约束 |
| :--- | :--- | :--- |
| `public/audio/` | 背景音乐与可选歌词 | `starboy.{m4a,mp3,wav}`、`starboy.lrc` |
| `public/cinema/landscape/` | 16:9 桌面循环视频与 3 段序列帧 | `{surface,underwater,midwater,abyss}-loop.{hevc.mp4,mp4}`；`{dive,descent,abyss}-frames/f000.webp`–`f071.webp`（72 帧） |
| `public/cinema/portrait/` | 9:16 移动循环视频与 3 段序列帧 | 同上视频命名；`{dive,descent,abyss}-frames/f000.webp`–`f047.webp`（48 帧） |
| `public/cinema/keyframes/{landscape,portrait}/` | 4 个海洋世界首帧静态海报 | `01-surface.webp`、`02-underwater.webp`、`03-midwater.webp`、`04-abyss.webp` |
| `public/cinema/raw/` | 原始未切帧母带 | 仅本地留档，生产部署前建议剔除或迁移至对象存储并配置 `NEXT_PUBLIC_MEDIA_BASE_URL` |
| `docs/assets/` | `README.md` 公开展示截图 | 小写连字符英文命名（如 `hero-surface.png`），**严禁**包含后台页面、个人隐私信息或浏览器书签栏 |

---

## 5. 发布前快速自检

1. **双语一致性**：新增/改动字段中英文均已填充，无残留占位符或硬编码隐私信息。
2. **隐私脱敏**：面向公开仓库提交的代码基线、文档与截图不含真实姓名、私人邮箱/微信号、默认开发口令或任何密钥。
3. **自动化校验**：代码仓文件改动后运行 `npm run check:all`（Lint + Typecheck + 20 套件 / 134 条 Vitest + Build）全部通过。
4. **真机/视口抽查**：在桌面（`>= 1280px`）与移动视口（`390px`）核验文字对比度、3D 环幕交互与草稿预览。
