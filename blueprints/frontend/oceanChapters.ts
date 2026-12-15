export interface OceanChapter {
  code: string;
  id: string;
  target: string | number;
  enName: string;
  zhName: string;
  depthLabel: string;
  minRatio: number;
}

export const OCEAN_CHAPTERS: ReadonlyArray<OceanChapter> = [
  {
    code: "01",
    id: "surface",
    target: 0,
    enName: "SURFACE",
    zhName: "海面之上",
    depthLabel: "0000M",
    minRatio: 0,
  },
  {
    code: "02",
    id: "story",
    target: "#story",
    enName: "SHALLOWS",
    zhName: "透光浅域",
    depthLabel: "0400M",
    minRatio: 0.125,
  },
  {
    code: "03",
    id: "transition-midwater",
    target: "#transition-midwater",
    enName: "DESCENT",
    zhName: "光线渐隐",
    depthLabel: "0550M",
    minRatio: 0.275,
  },
  {
    code: "04",
    id: "projects",
    target: "#projects",
    enName: "MIDWATER",
    zhName: "蔚蓝中层",
    depthLabel: "0900M",
    minRatio: 0.41,
  },
  {
    code: "05",
    id: "lab",
    target: "#lab",
    enName: "LAB",
    zhName: "深海实验室",
    depthLabel: "1400M",
    minRatio: 0.58,
  },
  {
    code: "06",
    id: "transition-abyss",
    target: "#transition-abyss",
    enName: "ABYSS DIVE",
    zhName: "深渊潜行",
    depthLabel: "1800M",
    minRatio: 0.74,
  },
  {
    code: "07",
    id: "now",
    target: "#now",
    enName: "SEABED",
    zhName: "深海之境",
    depthLabel: "2000M",
    minRatio: 0.88,
  },
];

export interface PrimaryNavItem {
  href: string;
  code: string;
  zh: string;
  en: string;
  depth: string;
}

export const PRIMARY_NAV_ITEMS: ReadonlyArray<PrimaryNavItem> = [
  { href: "#story", code: "02", zh: "关于", en: "Story", depth: "0400M" },
  { href: "#projects", code: "04", zh: "作品", en: "Projects", depth: "0900M" },
  { href: "#lab", code: "05", zh: "实验室", en: "Lab", depth: "1400M" },
  { href: "#now", code: "07", zh: "此刻", en: "Now", depth: "1850M" },
  { href: "#contact", code: "07", zh: "联系", en: "Contact", depth: "2000M" },
];

export function getChapter(id: OceanChapter["id"]): OceanChapter {
  return OCEAN_CHAPTERS.find((c) => c.id === id) ?? OCEAN_CHAPTERS[0];
}

export function formatChapterEyebrow(
  chapter: OceanChapter,
  locale: "zh" | "en",
  overrideDepth?: string
): string {
  const depth = overrideDepth ?? chapter.depthLabel;
  return locale === "zh"
    ? `${chapter.code} / ${chapter.zhName} · ${depth}`
    : `${chapter.code} / ${chapter.enName} · ${depth}`;
}
