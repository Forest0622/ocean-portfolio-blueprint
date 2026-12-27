export interface KnowledgeEntry {
  id: string;
  category: string;
  title: string;
  questions: string[];
  keywords: string[];
  answerZh: string;
  answerEn: string;
  variantsZh?: string[];
  variantsEn?: string[];
  repeatReplyZh?: string;
  repeatReplyEn?: string;
  enabled: boolean;
  updatedAt?: string;
  deletedAt?: string;
}

export interface CachedQaRecord {
  id: string;
  question: string;
  normalizedQuestion: string;
  altQuestions?: string[];
  expandedAt?: string;
  auditedAt?: string;
  answer: string;
  locale: "zh" | "en";
  model: string;
  hits: number;
  createdAt: string;
  lastHitAt: string;
  deletedAt?: string;
}

export interface KnowledgeMatchResult {
  entry: KnowledgeEntry;
  score: number;
  matchedBy: "exact" | "semantic" | "keywords";
}

export const KB_CATEGORY_ORDER = [
  "日常寒暄",
  "个人故事",
  "AI工作流",
  "硬件项目",
  "开源工具",
  "技术栈",
  "装备与审美",
  "比赛与规划",
  "性格与生活",
  "社交与边界",
  "联系方式",
  "访客精选",
] as const;

const KB_CATEGORY_RANK = new Map<string, number>(
  KB_CATEGORY_ORDER.map((cat, idx) => [cat, idx])
);

/**
 * Canonically sorts knowledge base entries by `KB_CATEGORY_ORDER`, then
 * deterministically by title (zh-CN localeCompare) within each category.
 */
export function sortKnowledgeEntriesByCategory(
  entries: KnowledgeEntry[]
): KnowledgeEntry[] {
  return [...entries].sort((a, b) => {
    const rankA = KB_CATEGORY_RANK.get(a.category) ?? KB_CATEGORY_ORDER.length;
    const rankB = KB_CATEGORY_RANK.get(b.category) ?? KB_CATEGORY_ORDER.length;
    if (rankA !== rankB) return rankA - rankB;

    if (rankA === KB_CATEGORY_ORDER.length && a.category !== b.category) {
      return a.category.localeCompare(b.category, "zh-CN");
    }

    const titleDiff = a.title.localeCompare(b.title, "zh-CN");
    if (titleDiff !== 0) return titleDiff;
    return a.id.localeCompare(b.id);
  });
}

const ZH_TRAILING_PARTICLES = /[吗呢吧啊呀哦哈嘛啦么]+$/g;
const PUNCT_AND_SPACE = /[\s\p{P}\p{S}]+/gu;

const ZH_STOP_PHRASES = [
  "请问一下",
  "想问一下",
  "能不能",
  "是不是",
  "有没有",
  "为什么",
  "怎么说",
  "怎么样",
  "好不好",
  "请问",
  "一下",
  "什么",
  "怎么",
  "可以",
  "你的",
  "他的",
  "知道",
  "觉得",
  "如何",
  "哪些",
  "多少",
  "关于",
  "聊聊",
  "说说",
  "讲讲",
  "平时",
  "一般",
  "目前",
  "现在",
  "自己",
];

const EN_STOP_WORDS = new Set([
  "what",
  "is",
  "are",
  "was",
  "were",
  "the",
  "a",
  "an",
  "how",
  "does",
  "do",
  "did",
  "you",
  "your",
  "he",
  "his",
  "him",
  "about",
  "tell",
  "me",
  "caelsen",
  "who",
  "why",
  "can",
  "could",
  "would",
  "any",
  "have",
  "has",
  "in",
  "on",
  "of",
  "to",
  "for",
  "with",
  "and",
  "or",
  "it",
  "that",
  "this",
]);

export function normalizeQuestion(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(PUNCT_AND_SPACE, "")
    .replace(ZH_TRAILING_PARTICLES, "");
}

function stripZhStopPhrases(text: string): string {
  let out = text;
  for (const phrase of ZH_STOP_PHRASES) {
    out = out.split(phrase).join(" ");
  }
  return out;
}

/**
 * Extracts mixed Chinese character bigrams/short runs + English word tokens
 * symmetrically regardless of string length.
 */
function extractRawTokens(text: string, stripStops: boolean): Set<string> {
  const base = stripStops ? stripZhStopPhrases(text.toLowerCase()) : text.toLowerCase();
  const cleaned = base.replace(/[\p{P}\p{S}]+/gu, " ").trim();
  const tokens = new Set<string>();

  // Latin/number words
  const words = cleaned.match(/[a-z0-9]+(?:[-_][a-z0-9]+)*/g) ?? [];
  for (const w of words) {
    if (stripStops && EN_STOP_WORDS.has(w)) continue;
    if (w.length >= 2 || w === "c") {
      tokens.add(w);
    }
  }

  // Chinese runs -> 2-grams + 1–2 char core runs (symmetric across lengths)
  const zhRuns = cleaned.match(/[\u4e00-\u9fa5]+/g) ?? [];
  for (const run of zhRuns) {
    const trimmed = run.replace(ZH_TRAILING_PARTICLES, "");
    if (!trimmed) continue;
    if (trimmed.length <= 2) {
      tokens.add(trimmed);
    }
    for (let i = 0; i < trimmed.length - 1; i++) {
      tokens.add(trimmed.slice(i, i + 2));
    }
  }

  return tokens;
}

function extractContentTokens(text: string): Set<string> {
  const stripped = extractRawTokens(text, true);
  if (stripped.size > 0) return stripped;
  return extractRawTokens(text, false);
}

export function computeQuestionSimilarity(a: string, b: string): number {
  const normA = normalizeQuestion(a);
  const normB = normalizeQuestion(b);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  // Strong containment signal for near-identical phrasing
  if (
    normA.length >= 4 &&
    normB.length >= 4 &&
    (normA.includes(normB) || normB.includes(normA))
  ) {
    const ratio = Math.min(normA.length, normB.length) / Math.max(normA.length, normB.length);
    if (ratio >= 0.6) {
      return Math.min(0.95, 0.72 + ratio * 0.25);
    }
  }

  const setA = extractContentTokens(a);
  const setB = extractContentTokens(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let overlap = 0;
  for (const t of setA) {
    if (setB.has(t)) overlap++;
  }
  if (overlap === 0) return 0;

  // Dice coefficient works well for short-to-medium natural language questions
  const dice = (2 * overlap) / (setA.size + setB.size);
  // Overlap coefficient helps when user asks a concise question matching a longer canonical question
  const overlapCoeff = overlap / Math.min(setA.size, setB.size);

  return Math.min(0.96, dice * 0.7 + overlapCoeff * 0.3);
}

/**
 * Detects short pronouns / follow-up requests that depend on prior chat turns,
 * so we skip single-turn cache/KB direct hit and let the Cloud LLM handle context.
 */
export function isContextDependentFollowUp(
  question: string,
  priorUserTurns: number
): boolean {
  if (priorUserTurns <= 0) return false;
  const q = question.trim().toLowerCase();
  if (q.length <= 4) return true;
  if (
    /^(那|那它|这个|那个|那个项目|它|他呢|然后呢|继续|再说说|详细说说|展开|展开讲讲|刚才|上面|具体怎么|为什么|怎么说|具体点|还有吗|还有呢|more|why|how so|tell me more|explain more|elaborate|follow up|what about|what else)/.test(
      q
    ) &&
    q.length <= 22
  ) {
    return true;
  }
  return false;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findKeywordSpan(lowerQuery: string, kw: string): { start: number; end: number } | null {
  if (!kw) return null;
  const isAsciiOnly = /^[a-z0-9._+-]+$/.test(kw);
  if (isAsciiOnly) {
    const re = new RegExp(`(?<![a-z0-9])${escapeRegex(kw)}(?![a-z0-9])`, "i");
    const m = re.exec(lowerQuery);
    if (!m || m.index === undefined) return null;
    return { start: m.index, end: m.index + m[0].length };
  }
  const idx = lowerQuery.indexOf(kw);
  if (idx === -1) return null;
  return { start: idx, end: idx + kw.length };
}

function matchEntryKeywords(
  lowerQuery: string,
  keywords: string[]
): string[] {
  const hits: Array<{ kw: string; start: number; end: number }> = [];
  for (const raw of keywords) {
    const kw = raw.trim().toLowerCase();
    if (!kw) continue;
    const span = findKeywordSpan(lowerQuery, kw);
    if (span) {
      hits.push({ kw, start: span.start, end: span.end });
    }
  }
  if (hits.length <= 1) return hits.map((h) => h.kw);

  // Deduplicate overlapping matched spans: keep longer/more specific keywords first
  hits.sort((a, b) => (b.end - b.start) - (a.end - a.start));
  const accepted: Array<{ kw: string; start: number; end: number }> = [];
  for (const candidate of hits) {
    const overlaps = accepted.some(
      (existing) =>
        candidate.start < existing.end && candidate.end > existing.start
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }
  return accepted.map((h) => h.kw);
}

const PERSONAL_OR_PROPRIETARY_RE =
  /(caelsen|forest0622|ollalink|ocean-portfolio-blueprint|dev-field-guide|real-address-generator|typoraenhancer|screen-listen|你|他|你们|你的|他的|官网|个人网站|博主|作者|站长|\byou\b|\byour\b|\bhe\b|\bhis\b|\bhim\b|\bauthor\b|\bportfolio\b)/i;

const GENERAL_CONCEPT_RE =
  /(什么是|啥是|是什么意思|怎么学|怎么做|怎么用|怎么买|怎么下载|怎么安装|多少钱|好玩吗|好玩的地方|值得买|原理是什么|介绍一下|是谁|哪年|what is|define |how to |how does |how much|who is )/i;

const PROPRIETARY_KEYWORDS = new Set([
  "ollalink",
  "ocean-portfolio-blueprint",
  "dev-field-guide",
  "real-address-generator",
  "typoraenhancer",
  "screen-listen-console",
  "forest0622",
  "caelsen",
]);

function isComplexOrMultiIntentQuery(query: string): boolean {
  const trimmed = query.trim();
  const hasZh = /[\u4e00-\u9fa5]/.test(trimmed);
  if (hasZh && trimmed.length > 48) return true;
  if (!hasZh) {
    const wordCount = (trimmed.match(/[a-z0-9]+/gi) ?? []).length;
    if (wordCount > 24) return true;
  }

  const questionMarkCount = (trimmed.match(/[？?]/g) ?? []).length;
  if (questionMarkCount >= 2) return true;

  if (
    /(对比|区别|同时|顺便|另外|而且|\bcompare\b|\bversus\b|\band also\b)/i.test(
      trimmed
    )
  ) {
    return true;
  }

  return false;
}

export function searchKnowledgeBase(
  query: string,
  entries: KnowledgeEntry[],
  directThreshold = 0.72
): {
  directHit: KnowledgeMatchResult | null;
  ragMatches: KnowledgeMatchResult[];
} {
  const normQuery = normalizeQuestion(query);
  if (!normQuery) {
    return { directHit: null, ragMatches: [] };
  }

  const enabledEntries = entries.filter((e) => e.enabled);
  if (enabledEntries.length === 0) {
    return { directHit: null, ragMatches: [] };
  }

  const lowerQuery = query.toLowerCase();
  const queryTokens = extractContentTokens(query);

  // Build corpus-level IDF weights for keywords and body tokens
  const kwDocFreq = new Map<string, number>();
  const bodyTokenDocFreq = new Map<string, number>();
  const entryBodyTokens = new Map<string, Set<string>>();

  for (const entry of enabledEntries) {
    const seenKw = new Set<string>();
    for (const rawKw of entry.keywords ?? []) {
      const kw = rawKw.trim().toLowerCase();
      if (kw && !seenKw.has(kw)) {
        seenKw.add(kw);
        kwDocFreq.set(kw, (kwDocFreq.get(kw) ?? 0) + 1);
      }
    }

    const bodyText = `${entry.title} ${entry.answerZh} ${entry.answerEn}`;
    const tokens = extractContentTokens(bodyText);
    entryBodyTokens.set(entry.id, tokens);
    for (const tok of tokens) {
      bodyTokenDocFreq.set(tok, (bodyTokenDocFreq.get(tok) ?? 0) + 1);
    }
  }

  const totalDocs = enabledEntries.length;
  const maxRawIdf = Math.log((totalDocs + 1) / 2) + 1;

  const getKeywordIdf = (kw: string): number => {
    const df = kwDocFreq.get(kw) ?? 1;
    const raw = Math.log((totalDocs + 1) / (df + 1)) + 1;
    const norm = maxRawIdf > 0 ? raw / maxRawIdf : 1;
    return Math.min(1, Math.max(0.4, norm));
  };

  const getTokenIdf = (tok: string): number => {
    const df = bodyTokenDocFreq.get(tok) ?? 1;
    const raw = Math.log((totalDocs + 1) / (df + 1)) + 1;
    const norm = maxRawIdf > 0 ? raw / maxRawIdf : 1;
    return Math.min(1, Math.max(0.4, norm));
  };

  const directCandidates: Array<{
    result: KnowledgeMatchResult;
    questionSim: number;
  }> = [];
  const ragScored: KnowledgeMatchResult[] = [];

  for (const entry of enabledEntries) {
    let bestQuestionSim = 0;
    let matchedBy: "exact" | "semantic" | "keywords" = "semantic";

    for (const candidate of entry.questions) {
      const sim = computeQuestionSimilarity(query, candidate);
      if (sim > bestQuestionSim) {
        bestQuestionSim = sim;
        matchedBy = sim >= 0.99 ? "exact" : "semantic";
      }
    }

    const titleSim = computeQuestionSimilarity(query, entry.title) * 0.88;
    let directScore = Math.max(bestQuestionSim, titleSim);

    const isSmallTalkEntry = entry.category === "日常寒暄";
    const isPrivacyEntry = entry.id === "kb-privacy-redline";
    const hasZhQuery = /[\u4e00-\u9fa5]/.test(query);
    const enWordCount = (query.trim().match(/[a-z0-9]+/gi) ?? []).length;
    const isShortSmallTalkQuery = hasZhQuery
      ? normQuery.length <= 10
      : enWordCount <= 4;

    // IDF-weighted, span-deduplicated keyword matching
    const matchedKeywords = matchEntryKeywords(lowerQuery, entry.keywords ?? []);
    let ragKwScore = 0;
    if (matchedKeywords.length > 0) {
      const totalIdf = matchedKeywords.reduce((sum, kw) => sum + getKeywordIdf(kw), 0);
      const isConciseTopic = normQuery.length <= 18;
      const isSingleSentenceQuery = normQuery.length <= 26;
      const hasProprietaryKw = matchedKeywords.some((kw) => PROPRIETARY_KEYWORDS.has(kw));

      // Preserve strong keyword recall for Tier-3 RAG even when Tier-1 is stricter
      if (isPrivacyEntry) {
        ragKwScore = Math.min(0.94, 0.76 + totalIdf * 0.14);
      } else if (isSmallTalkEntry) {
        ragKwScore = isShortSmallTalkQuery
          ? Math.min(0.9, 0.78 + Math.min(0.12, totalIdf * 0.08))
          : 0.35;
      } else if (isConciseTopic) {
        ragKwScore = Math.min(0.86, 0.54 + totalIdf * 0.22);
      } else if (isSingleSentenceQuery && matchedKeywords.length >= 2) {
        ragKwScore = Math.min(0.84, 0.50 + totalIdf * 0.18);
      } else {
        ragKwScore = Math.min(0.68, 0.34 + totalIdf * 0.14);
      }

      // Stricter Tier-1 direct-hit keyword scoring: a single generic keyword
      // (like "esp32" in "什么是esp32") must NOT solo-trigger Tier 1 unless the
      // query explicitly refers to Caelsen or one of his proprietary project IDs.
      const hasPersonalSubject = PERSONAL_OR_PROPRIETARY_RE.test(query);
      let directKwScore = 0;
      if (isPrivacyEntry) {
        directKwScore = ragKwScore;
      } else if (isSmallTalkEntry) {
        directKwScore = ragKwScore;
      } else if (matchedKeywords.length >= 2 && totalIdf >= 1.5) {
        directKwScore = isSingleSentenceQuery
          ? Math.min(0.86, 0.50 + totalIdf * 0.18)
          : Math.min(0.68, 0.34 + totalIdf * 0.14);
      } else if (
        matchedKeywords.length === 1 &&
        isConciseTopic &&
        (hasProprietaryKw || (hasPersonalSubject && totalIdf >= 0.9))
      ) {
        directKwScore = Math.min(0.84, 0.52 + totalIdf * 0.22);
      } else {
        directKwScore = Math.min(0.56, 0.32 + totalIdf * 0.14);
      }

      if (directKwScore > directScore && bestQuestionSim < 0.99) {
        directScore = directKwScore;
        matchedBy = "keywords";
      } else if (directScore > 0 && bestQuestionSim < 0.99 && !isSmallTalkEntry) {
        const boost = Math.min(0.16, Math.max(0.04, totalIdf * 0.06));
        directScore = Math.min(0.96, directScore + boost);
      }
    }

    if (isSmallTalkEntry && !isShortSmallTalkQuery && bestQuestionSim < 0.92) {
      directScore = Math.min(directScore, 0.45);
    }

    // General encyclopedia / concept guard: questions like "什么是esp32"
    // or "WebSocket协议原理是什么" with no personal subject
    // must route to Tier-3 Cloud + RAG.
    const isGeneralNonPersonalQuery =
      GENERAL_CONCEPT_RE.test(query) && !PERSONAL_OR_PROPRIETARY_RE.test(query);
    if (isGeneralNonPersonalQuery && bestQuestionSim < 0.92 && !isPrivacyEntry) {
      directScore = Math.min(directScore, 0.56);
    }

    // Novel ASCII/tech entity guard: if the query introduces an English/alphanumeric
    // term (len >= 3) that doesn't appear anywhere in this entry, penalize Tier-1 direct
    // score so out-of-KB questions fall through to Tier-3 RAG synthesis.
    const queryAsciiTerms = lowerQuery.match(/[a-z0-9]{3,}(?:[-_][a-z0-9]+)*/g) ?? [];
    if (
      queryAsciiTerms.length > 0 &&
      bestQuestionSim < 0.96 &&
      entry.id !== "kb-privacy-redline"
    ) {
      const entryAllText = `${entry.title} ${entry.questions.join(" ")} ${entry.keywords.join(" ")} ${entry.answerZh} ${entry.answerEn}`.toLowerCase();
      const hasUnseenAsciiTerm = queryAsciiTerms.some(
        (term) => !EN_STOP_WORDS.has(term) && !entryAllText.includes(term)
      );
      if (hasUnseenAsciiTerm) {
        directScore = Math.max(0, directScore - 0.22);
      }
    }

    // Body token IDF overlap (BM25-lite) for RAG retrieval
    let bodyScore = 0;
    const bodyTokens = entryBodyTokens.get(entry.id);
    if (queryTokens.size > 0 && bodyTokens && bodyTokens.size > 0) {
      let matchedWeight = 0;
      let totalQueryWeight = 0;
      for (const tok of queryTokens) {
        const w = getTokenIdf(tok);
        totalQueryWeight += w;
        if (bodyTokens.has(tok)) {
          matchedWeight += w;
        }
      }
      if (totalQueryWeight > 0 && matchedWeight > 0) {
        const coverage = matchedWeight / totalQueryWeight;
        const density = matchedWeight / Math.sqrt(bodyTokens.size);
        bodyScore = Math.min(0.92, coverage * 0.75 + Math.min(0.25, density * 0.35));
      }
    }

    const ragScore = Math.max(
      directScore,
      ragKwScore,
      directScore * 0.65 + bodyScore * 0.55
    );

    if (directScore >= 0.28) {
      directCandidates.push({
        result: {
          entry,
          score: Number(directScore.toFixed(3)),
          matchedBy,
        },
        questionSim: bestQuestionSim,
      });
    }

    if (!isSmallTalkEntry && ragScore >= 0.2) {
      ragScored.push({
        entry,
        score: Number(ragScore.toFixed(3)),
        matchedBy,
      });
    }
  }

  directCandidates.sort((a, b) => b.result.score - a.result.score);
  ragScored.sort((a, b) => b.score - a.score);

  let top1 = directCandidates[0] ?? null;
  let top2 = directCandidates[1] ?? null;

  // Never let small talk hijack a substantive question (e.g., "你好，他打瓦什么段位？")
  if (top1 && top1.result.entry.category === "日常寒暄") {
    const substantiveCandidates = directCandidates.filter(
      (c) => c.result.entry.category !== "日常寒暄"
    );
    const bestSubstantive = substantiveCandidates[0] ?? null;
    if (bestSubstantive && bestSubstantive.result.score >= 0.58) {
      top1 = bestSubstantive;
      top2 = substantiveCandidates[1] ?? null;
    }
  }

  let directHit: KnowledgeMatchResult | null = null;

  if (top1 && top1.result.score >= directThreshold) {
    const complexQuery = isComplexOrMultiIntentQuery(query);
    const isPrivacyHit = top1.result.entry.id === "kb-privacy-redline";

    if (complexQuery && top1.questionSim < 0.92 && !isPrivacyHit) {
      // Multi-part or long queries should be synthesized by Cloud LLM via RAG
      directHit = null;
    } else if (
      top1.result.score < 0.88 &&
      top1.result.matchedBy !== "exact" &&
      !isPrivacyHit &&
      top2 &&
      top1.result.score - top2.result.score < 0.05
    ) {
      // Ambiguous close tie — let Tier-3 RAG synthesize both entries
      directHit = null;
    } else {
      directHit = top1.result;
    }
  }

  return {
    directHit,
    ragMatches: ragScored.slice(0, 4),
  };
}

export function matchCachedQa(
  query: string,
  cache: CachedQaRecord[],
  locale: "zh" | "en",
  threshold = 0.82
): { record: CachedQaRecord; score: number } | null {
  const normQuery = normalizeQuestion(query);
  if (!normQuery) return null;

  let best: { record: CachedQaRecord; score: number } | null = null;

  for (const item of cache) {
    if (item.locale !== locale) continue;
    if (item.normalizedQuestion === normQuery) {
      return { record: item, score: 1 };
    }

    const candidates = [item.question, ...(item.altQuestions ?? [])];
    for (const candidate of candidates) {
      const clean = candidate?.trim();
      if (!clean) continue;
      if (normalizeQuestion(clean) === normQuery) {
        return { record: item, score: 1 };
      }
      const sim = computeQuestionSimilarity(query, clean);
      if (sim >= threshold && (!best || sim > best.score)) {
        best = { record: item, score: Number(sim.toFixed(3)) };
      }
    }
  }

  return best;
}

export function detectQueryLocale(query: string, fallback: "zh" | "en"): "zh" | "en" {
  if (/[\u4e00-\u9fa5]/.test(query)) return "zh";
  if (/[a-zA-Z]{3,}/.test(query)) return "en";
  return fallback;
}

/**
 * Selects a varied local knowledge-base answer based on conversation history,
 * avoiding verbatim repetition and triggering playful nudges when a visitor repeats.
 */
export function pickKnowledgeAnswer(
  entry: KnowledgeEntry,
  locale: "zh" | "en",
  recentHistory: Array<{ role: "user" | "assistant"; content: string }>,
  currentQuery: string
): string {
  const isEn = locale === "en";
  const primary = isEn
    ? entry.answerEn.trim() || entry.answerZh.trim()
    : entry.answerZh.trim() || entry.answerEn.trim();
  if (!primary) return "";

  const rawVariants = isEn
    ? entry.variantsEn?.length
      ? entry.variantsEn
      : entry.variantsZh ?? []
    : entry.variantsZh?.length
      ? entry.variantsZh
      : entry.variantsEn ?? [];

  const pool: string[] = [];
  const seen = new Set<string>();
  for (const item of [primary, ...rawVariants]) {
    const clean = item.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      pool.push(clean);
    }
  }

  const defaultRepeat =
    entry.category === "日常寒暄"
      ? isEn
        ? "Haha, loud and clear! Throw me a real question about Caelsen's builds, hardware, or VALORANT next 😆"
        : "哈哈信号真的满格在线！都聊了好几轮啦，不如抛个关于 Caelsen 项目、硬件或打瓦的问题考考我 😆"
      : isEn
        ? "We covered this one already! Type \"tell me more\" if you want a deeper breakdown."
        : "这个刚才已经聊过一轮啦～如果想听更细的技术拆解，直接发一句「展开讲讲」，我拉云端大脑给你深挖！";

  const repeatLine = (
    (isEn ? entry.repeatReplyEn : entry.repeatReplyZh)?.trim() || defaultRepeat
  ).trim();

  const usedAssistantTexts = new Set<string>();
  let priorPoolHits = 0;
  let priorSameQuestionHits = 0;
  const normCurrent = normalizeQuestion(currentQuery);

  for (const msg of recentHistory) {
    const trimmed = msg.content.trim();
    if (msg.role === "assistant") {
      usedAssistantTexts.add(trimmed);
      if (seen.has(trimmed) || trimmed === repeatLine) {
        priorPoolHits++;
      }
    } else if (msg.role === "user" && normCurrent && normalizeQuestion(trimmed) === normCurrent) {
      priorSameQuestionHits++;
    }
  }

  const repeatCount = Math.max(priorPoolHits, priorSameQuestionHits);
  const unused = pool.filter((ans) => !usedAssistantTexts.has(ans));

  if (
    (repeatCount >= Math.max(2, pool.length) || unused.length === 0) &&
    !usedAssistantTexts.has(repeatLine)
  ) {
    return repeatLine;
  }

  if (unused.length > 0) {
    if (entry.category === "日常寒暄") {
      return unused[Math.floor(Math.random() * unused.length)] ?? unused[0];
    }
    return unused[0];
  }

  const lastAssistant = [...recentHistory]
    .reverse()
    .find((m) => m.role === "assistant")
    ?.content.trim();
  const cycle = [...pool, repeatLine];
  const nonImmediate = cycle.filter((ans) => ans !== lastAssistant);
  if (nonImmediate.length > 0) {
    return nonImmediate[0];
  }
  return primary;
}
