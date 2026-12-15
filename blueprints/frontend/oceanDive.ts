/**
 * Shared 4-World Pure Ocean Descent math & calibrated waterline trajectory.
 * Drives 3 scroll-scrubbed sequences (72-frame landscape / 48-frame portrait)
 * plus 4 dual-aspect, dual-codec (4K HEVC + 2K H.264) loop videos across 0000m -> 2000m.
 */

export type DiveSequenceId = "dive" | "descent" | "abyss";
export type OceanMediaVariant = "landscape" | "portrait";
export type OceanLoopStageId = "surface" | "underwater" | "midwater" | "abyss";
export type OceanStageId =
  | "surface"
  | "plunge"
  | "shallows"
  | "descent"
  | "midwater"
  | "abyss-dive"
  | "abyss";

export interface TransitionAnchors {
  midStart: number;
  midRange: number;
  abyssStart: number;
  abyssRange: number;
}

export const LANDSCAPE_FRAME_COUNT = 72;
export const PORTRAIT_FRAME_COUNT = 48;
export const DIVE_FRAME_COUNT = LANDSCAPE_FRAME_COUNT;
export const DESCENT_FRAME_COUNT = LANDSCAPE_FRAME_COUNT;
export const ABYSS_FRAME_COUNT = LANDSCAPE_FRAME_COUNT;
export const PORTRAIT_ASPECT_THRESHOLD = 0.87;

const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "").replace(/\/$/, "");

function withMediaBase(path: string): string {
  return `${MEDIA_BASE}${path}`;
}

export function getMediaVariant(
  viewportWidth: number,
  viewportHeight: number
): OceanMediaVariant {
  if (
    viewportWidth > 0 &&
    viewportHeight > 0 &&
    viewportWidth / viewportHeight < PORTRAIT_ASPECT_THRESHOLD
  ) {
    return "portrait";
  }
  return "landscape";
}

export function getSequenceFrameCount(variant: OceanMediaVariant): number {
  return variant === "portrait" ? PORTRAIT_FRAME_COUNT : LANDSCAPE_FRAME_COUNT;
}

export const DIVE_RUNWAY_VH = 310; // Total height of sticky #surface section (desktop)
export const DIVE_SCROLL_VH = DIVE_RUNWAY_VH - 100; // 210vh of pinned dive travel (desktop)
export const MOBILE_BREAKPOINT_PX = 768;
export const MOBILE_DIVE_RUNWAY_VH = 240; // Tighter 240svh dive travel on mobile
export const MOBILE_DIVE_SCROLL_VH = MOBILE_DIVE_RUNWAY_VH - 100; // 140vh pinned dive travel on mobile

export const MIDWATER_RUNWAY_VH = 235; // 135vh pinned midwater descent travel (desktop)
export const MOBILE_MIDWATER_RUNWAY_VH = 175;
export const ABYSS_RUNWAY_VH = 245; // 145vh pinned abyss descent travel (desktop)
export const MOBILE_ABYSS_RUNWAY_VH = 180;

export const DIVE_VIDEO_ASPECT = 16 / 9;
export const PORTRAIT_VIDEO_ASPECT = 9 / 16;
export const MAX_DEPTH_METERS = 2000;

export interface FocalPoint {
  x: number;
  y: number;
}

/**
 * Calibrated CSS `object-position` / cover-draw focal targets [0..1] for each ocean world.
 * Keeps the right-biased sunlit crests, midwater fish school (x=69..99%), and deep humpback
 * whale (x=59.5..100%) framed inside portrait phones, tablets, 4:3, 16:9, and 21:9 screens.
 */
export const STAGE_FOCAL_POINTS: Record<
  "surface" | "shallows" | "midwater" | "abyss",
  FocalPoint
> = {
  surface: { x: 0.56, y: 0.5 },
  shallows: { x: 0.68, y: 0.48 },
  midwater: { x: 0.88, y: 0.5 },
  abyss: { x: 0.81, y: 0.48 },
};

export function getSequenceFocalPoint(
  seq: DiveSequenceId,
  seqT: number
): FocalPoint {
  const from =
    seq === "dive"
      ? STAGE_FOCAL_POINTS.surface
      : seq === "descent"
        ? STAGE_FOCAL_POINTS.shallows
        : STAGE_FOCAL_POINTS.midwater;
  const to =
    seq === "dive"
      ? STAGE_FOCAL_POINTS.shallows
      : seq === "descent"
        ? STAGE_FOCAL_POINTS.midwater
        : STAGE_FOCAL_POINTS.abyss;
  const e = smoothstep(0.08, 0.92, seqT);
  return {
    x: from.x + (to.x - from.x) * e,
    y: from.y + (to.y - from.y) * e,
  };
}

export function formatObjectPosition(fp: FocalPoint): string {
  return `${(fp.x * 100).toFixed(1)}% ${(fp.y * 100).toFixed(1)}%`;
}

export function getDiveScrollVh(viewportWidth: number): number {
  return viewportWidth > 0 && viewportWidth < MOBILE_BREAKPOINT_PX
    ? MOBILE_DIVE_SCROLL_VH
    : DIVE_SCROLL_VH;
}

export function isMobilePerfMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.innerWidth < MOBILE_BREAKPOINT_PX ||
    window.matchMedia("(pointer: coarse)").matches
  );
}

export interface LiveScrollMetrics {
  scrollY: number;
  maxScroll: number;
  scrollProgress: number; // 0..1 across entire page
  diveProgress: number; // 0..1 across the pinned surface->shallows plunge
  sequenceT: number; // 0..1 across dive-frames f000..f118
  midProgress: number; // 0..1 across #transition-midwater
  midSeqT: number; // 0..1 across descent-frames f000..f118
  abyssProgress: number; // 0..1 across #transition-abyss
  abyssSeqT: number; // 0..1 across abyss-frames f000..f118
  deepProgress: number; // 0..1 from underwater start to page bottom
  depthRatio: number; // 0..1 normalized depth ratio matching the 0 -> 2000m gauge
  depthMeters: number; // 0 -> 2000 integer meters
  waterlineViewportY: number; // 0..1 normalized viewport Y of wave meniscus on left Hero zone
  isSubmerged: boolean; // true once wave meniscus crosses top navigation bar
  activeStage: OceanStageId;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Calibrated [sequenceT, normalizedImageY] curve measured from b-dive.mp4
// Hugs the curved left-zone dome-port wave arch across the Hero copy
const WATERLINE_CURVE: ReadonlyArray<readonly [number, number]> = [
  [0.0, 1.04],
  [0.18, 0.96],
  [0.24, 0.82],
  [0.28, 0.68],
  [0.31, 0.54],
  [0.34, 0.43],
  [0.37, 0.39],
  [0.41, 0.38],
  [0.44, 0.34],
  [0.48, 0.22],
  [0.52, 0.12],
  [0.56, 0.05],
  [0.6, -0.06],
  [1.0, -0.12],
];

/**
 * Returns the calibrated wave meniscus Y position in image-normalized coordinates [0..1]
 * for a given sequence progress t in [0..1].
 */
export function getWaterlineImageY(sequenceT: number): number {
  const t = clamp(sequenceT, 0, 1);
  for (let i = 0; i < WATERLINE_CURVE.length - 1; i++) {
    const [t0, y0] = WATERLINE_CURVE[i];
    const [t1, y1] = WATERLINE_CURVE[i + 1];
    if (t <= t1) {
      const local = (t - t0) / Math.max(1e-6, t1 - t0);
      const eased = local * local * (3 - 2 * local);
      return y0 + (y1 - y0) * eased;
    }
  }
  return -0.12;
}

/**
 * Maps an image-space normalized Y coordinate (from a 16:9 or 9:16 frame rendered with object-fit: cover)
 * into viewport-normalized Y [0..1] for any screen aspect ratio.
 */
export function mapCoverYToViewport(imgY: number, viewportWidth: number, viewportHeight: number): number {
  if (viewportWidth <= 0 || viewportHeight <= 0) return imgY;
  const vpAspect = viewportWidth / viewportHeight;
  const variant = getMediaVariant(viewportWidth, viewportHeight);
  const srcAspect = variant === "portrait" ? PORTRAIT_VIDEO_ASPECT : DIVE_VIDEO_ASPECT;
  if (vpAspect > srcAspect) {
    const scaleY = vpAspect / srcAspect;
    return (imgY - 0.5) * scaleY + 0.5;
  }
  return imgY;
}

export function computeScrollMetrics(
  scrollY: number,
  viewportWidth: number,
  viewportHeight: number,
  scrollHeight: number,
  anchors?: TransitionAnchors
): LiveScrollMetrics {
  const vh = Math.max(1, viewportHeight);
  const maxScroll = Math.max(1, scrollHeight - vh);
  const atBottom = scrollY >= maxScroll - 2;
  const scrollProgress = atBottom ? 1 : clamp(scrollY / maxScroll, 0, 1);

  const diveRangePx = Math.max(1, (getDiveScrollVh(viewportWidth) / 100) * vh);
  const diveProgress = clamp(scrollY / diveRangePx, 0, 1);

  // Small 1.5% deadband at very top so idle surface video plays smoothly before scrub kicks in
  const sequenceT = clamp((diveProgress - 0.015) / 0.945, 0, 1);

  const deepRangePx = Math.max(1, maxScroll - diveRangePx);
  const deepProgress = atBottom ? 1 : clamp((scrollY - diveRangePx) / deepRangePx, 0, 1);

  const hasValidAnchors =
    anchors !== undefined &&
    anchors.midRange > 0 &&
    anchors.abyssRange > 0 &&
    anchors.abyssStart > anchors.midStart;

  const midProgress = hasValidAnchors
    ? clamp((scrollY - anchors.midStart) / anchors.midRange, 0, 1)
    : 0;
  const midSeqT = clamp((midProgress - 0.02) / 0.94, 0, 1);

  const abyssProgress = hasValidAnchors
    ? clamp((scrollY - anchors.abyssStart) / anchors.abyssRange, 0, 1)
    : 0;
  const abyssSeqT = clamp((abyssProgress - 0.02) / 0.94, 0, 1);

  // Calibrate depthRatio across the 4 real ocean worlds (0000m -> 0260m -> 0856m -> 1800m -> 2000m)
  let depthRatio = 0;
  if (atBottom) {
    depthRatio = 1;
  } else if (hasValidAnchors) {
    const midEnd = anchors.midStart + anchors.midRange;
    const abyssEnd = anchors.abyssStart + anchors.abyssRange;

    if (scrollY <= diveRangePx) {
      depthRatio = sequenceT > 0.2 ? smoothstep(0.2, 1.0, sequenceT) * 0.13 : 0;
    } else if (scrollY <= anchors.midStart) {
      const t = clamp((scrollY - diveRangePx) / Math.max(1, anchors.midStart - diveRangePx), 0, 1);
      depthRatio = 0.13 + t * 0.145; // 0260m -> 0550m
    } else if (scrollY <= midEnd) {
      depthRatio = 0.275 + midProgress * 0.153; // 0550m -> 0856m
    } else if (scrollY <= anchors.abyssStart) {
      const t = clamp((scrollY - midEnd) / Math.max(1, anchors.abyssStart - midEnd), 0, 1);
      depthRatio = 0.428 + t * 0.297; // 0856m -> 1450m
    } else if (scrollY <= abyssEnd) {
      depthRatio = 0.725 + abyssProgress * 0.175; // 1450m -> 1800m
    } else {
      const t = clamp((scrollY - abyssEnd) / Math.max(1, maxScroll - abyssEnd), 0, 1);
      depthRatio = 0.9 + t * 0.1; // 1800m -> 2000m
    }
    depthRatio = clamp(depthRatio, 0, 1);
  } else if (sequenceT > 0.2) {
    const plungeRatio = smoothstep(0.2, 1.0, sequenceT) * 0.13;
    const deeperRatio = deepProgress * 0.87;
    depthRatio = clamp(plungeRatio + deeperRatio, 0, 1);
  }

  const depthMeters = Math.round(depthRatio * MAX_DEPTH_METERS);

  const imgY = getWaterlineImageY(sequenceT);
  const waterlineViewportY = mapCoverYToViewport(imgY, viewportWidth, viewportHeight);

  // Submerged once the real wave meniscus passes the top navigation bar (~8% from top)
  const isSubmerged = sequenceT >= 0.54 || diveProgress >= 0.98;

  let activeStage: OceanStageId = "surface";
  if (abyssProgress >= 0.96) {
    activeStage = "abyss";
  } else if (abyssProgress > 0.015) {
    activeStage = "abyss-dive";
  } else if (midProgress >= 0.96) {
    activeStage = "midwater";
  } else if (midProgress > 0.015) {
    activeStage = "descent";
  } else if (diveProgress >= 0.96) {
    activeStage = "shallows";
  } else if (diveProgress > 0.015) {
    activeStage = "plunge";
  }

  return {
    scrollY,
    maxScroll,
    scrollProgress,
    diveProgress,
    sequenceT,
    midProgress,
    midSeqT,
    abyssProgress,
    abyssSeqT,
    deepProgress,
    depthRatio,
    depthMeters,
    waterlineViewportY,
    isSubmerged,
    activeStage,
  };
}

/**
 * Solves the exact page scrollY (px) whose depth gauge displays `targetMeters` [0..2000].
 * Uses binary search over `computeScrollMetrics` since depthRatio is monotonic in scrollY.
 */
export function resolveScrollYForDepthMeters(
  targetMeters: number,
  viewportWidth: number,
  viewportHeight: number,
  scrollHeight: number,
  anchors?: TransitionAnchors
): number {
  const vh = Math.max(1, viewportHeight);
  const maxScroll = Math.max(1, scrollHeight - vh);
  const clampedMeters = clamp(Math.round(targetMeters), 0, MAX_DEPTH_METERS);

  if (clampedMeters <= 0) return 0;
  if (clampedMeters >= MAX_DEPTH_METERS) return maxScroll;

  let lo = 0;
  let hi = maxScroll;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) * 0.5;
    const metrics = computeScrollMetrics(mid, viewportWidth, vh, scrollHeight, anchors);
    if (metrics.depthMeters < clampedMeters) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return Math.round((lo + hi) * 0.5);
}

export interface LoopVideoSources {
  hevc: string;
  h264: string;
}

const KEYFRAME_STAGE_PREFIX: Record<OceanLoopStageId, string> = {
  surface: "01-surface",
  underwater: "02-underwater",
  midwater: "03-midwater",
  abyss: "04-abyss",
};

const STAGE_MEDIA_VERSION: Partial<Record<OceanLoopStageId, string>> = {
  abyss: "2",
};

function withStageVersion(stage: OceanLoopStageId, url: string): string {
  const ver = STAGE_MEDIA_VERSION[stage];
  return ver ? `${url}?v=${ver}` : url;
}

export function getLoopVideoSources(
  stage: OceanLoopStageId,
  variant: OceanMediaVariant
): LoopVideoSources {
  return {
    hevc: withStageVersion(
      stage,
      withMediaBase(`/cinema/${variant}/${stage}-loop.hevc.mp4`)
    ),
    h264: withStageVersion(
      stage,
      withMediaBase(`/cinema/${variant}/${stage}-loop.mp4`)
    ),
  };
}

export function getKeyframePosterUrl(
  stage: OceanLoopStageId,
  variant: OceanMediaVariant
): string {
  const prefix = KEYFRAME_STAGE_PREFIX[stage];
  return withStageVersion(
    stage,
    withMediaBase(`/cinema/keyframes/${variant}/${prefix}.webp`)
  );
}

export function getSequenceFrameUrl(
  seq: DiveSequenceId,
  index: number,
  variant: OceanMediaVariant
): string {
  const maxIdx = getSequenceFrameCount(variant) - 1;
  const clamped = clamp(Math.round(index), 0, maxIdx);
  const base =
    seq === "dive"
      ? "dive-frames"
      : seq === "descent"
        ? "descent-frames"
        : "abyss-frames";
  const folder = withMediaBase(`/cinema/${variant}/${base}`);
  return `${folder}/f${String(clamped).padStart(3, "0")}.webp`;
}

export function getDiveFrameUrl(
  index: number,
  variant: OceanMediaVariant = "landscape"
): string {
  return getSequenceFrameUrl("dive", index, variant);
}
