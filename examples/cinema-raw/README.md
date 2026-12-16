# Ocean Cinema Raw Sample Clips (`0m → 2000m`)

这组 7 段原始海洋视频母片作为 `ocean-portfolio-blueprint` 的**深度滚动舞台参考样例素材**，对应官网从海面（`0m`）潜入渊底（`2000m`）的完整视觉镜头：

| 文件 | 深度层 / 用途 | 角色 |
| :--- | :--- | :--- |
| `a-surface.mp4` | `0m` 海面与首屏 | 循环背景母片（`surface-loop`） |
| `b-dive.mp4` | `0m → 420m` 入水下潜 | 滚动序列帧母片（`dive-frames`） |
| `c-underwater.mp4` | `420m` 浅海理念区 | 循环背景母片（`underwater-loop`） |
| `d-descent.mp4` | `420m → 900m` 中层下潜 | 滚动序列帧母片（`descent-frames`） |
| `e-midwater-loop.mp4` | `900m–1300m` 中层/深蓝 | 循环背景母片（`midwater-loop`） |
| `f-abyss-dive.mp4` | `1300m → 2000m` 渊底深潜 | 滚动序列帧母片（`abyss-frames`） |
| `g-abyss-loop.mp4` | `1600m–2000m` 深海与渊底 | 循环背景母片（`abyss-loop`） |

## 生产构建转换建议

不要直接将原始母片放到线上 `public/` 目录加载，建议按 [`docs/CONTENT_GUIDE.md`](../../docs/CONTENT_GUIDE.md) 与 [`blueprints/frontend/oceanDive.ts`](../../blueprints/frontend/oceanDive.ts) 的规范用 `ffmpeg` 离线转码：

1. **循环背景段（`a` / `c` / `e` / `g`）**：分别导出 H.264（`.mp4`，CRF 26–28）与 HEVC（`.hevc.mp4`，Safari 优先）双轨横/竖屏循环视频；
2. **滚动过渡段（`b` / `d` / `f`）**：按固定帧数抽取 WebP 关键帧（桌面 48–72 帧、移动端 24 帧采样）供滚动驱动渲染，实现零卡顿顺滑潜海体验。
