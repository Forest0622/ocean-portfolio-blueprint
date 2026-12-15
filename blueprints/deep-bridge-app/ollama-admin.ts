import type { CachedQaRecord, KnowledgeEntry } from "@/lib/knowledge";
import {
  buildExpandSynonymsMessages,
  buildGenerateEntriesMessages,
  buildRefineCacheMessages,
  parseExpandedSynonyms,
  parseGeneratedDrafts,
  parseRefinedCacheDraft,
  type GeneratedKbDraft,
  type LlmChatMessage,
} from "@/lib/kb-ai-prompts";
import {
  buildCacheAbsorptionMessages,
  buildKbDedupeMessages,
  findLocalDuplicateCandidates,
  parseCacheAbsorptionReply,
  parseKbDedupeReply,
  type CacheAbsorptionSuggestion,
  type KbDuplicateMergeSuggestion,
} from "@/lib/kb-organizer";
import { isTauriRuntime, nativeOllamaFetch } from "@/lib/client/bridge-native";

export const DEFAULT_OLLAMA_BASE_URL = "http://127.0.0.1:11434";
const OLLAMA_URL_STORAGE_KEY = "caelsen:admin:ollama-url";

export function getOllamaBaseUrl(): string {
  if (typeof window === "undefined") return DEFAULT_OLLAMA_BASE_URL;
  const saved = window.localStorage.getItem(OLLAMA_URL_STORAGE_KEY)?.trim();
  if (!saved) return DEFAULT_OLLAMA_BASE_URL;
  return saved.replace(/\/+$/, "");
}

export function setOllamaBaseUrl(url: string): string {
  const cleaned = url.trim().replace(/\/+$/, "") || DEFAULT_OLLAMA_BASE_URL;
  if (typeof window !== "undefined") {
    if (cleaned === DEFAULT_OLLAMA_BASE_URL) {
      window.localStorage.removeItem(OLLAMA_URL_STORAGE_KEY);
    } else {
      window.localStorage.setItem(OLLAMA_URL_STORAGE_KEY, cleaned);
    }
  }
  return cleaned;
}

export interface LocalOllamaProbeResult {
  available: boolean;
  models: string[];
  recommendedModel: string | null;
}

function pickRecommendedModel(models: string[]): string | null {
  if (models.length === 0) return null;
  const generative = models.filter((m) => !/embed/i.test(m));
  const pool = generative.length > 0 ? generative : models;

  const exactQwen14b = pool.find((m) => /^qwen2\.5:14b\b/i.test(m));
  if (exactQwen14b) return exactQwen14b;

  const anyQwen25 = pool.find((m) => /^qwen2\.5\b/i.test(m));
  if (anyQwen25) return anyQwen25;

  const anyQwen3 = pool.find((m) => /^qwen3\b/i.test(m));
  if (anyQwen3) return anyQwen3;

  const exactDeepseek8b = pool.find((m) => m.toLowerCase() === "deepseek-r1:8b");
  if (exactDeepseek8b) return exactDeepseek8b;

  const preferred = pool.find((m) => /^(qwen|deepseek|llama|gemma)/i.test(m));
  return preferred ?? pool[0];
}

/**
 * Probes the local Mac Ollama daemon directly from the admin browser session.
 * Never throws: returns { available: false } on timeout, offline, or CORS blocks.
 */
export async function probeLocalOllama(
  timeoutMs = 1500
): Promise<LocalOllamaProbeResult> {
  const baseUrl = getOllamaBaseUrl();

  if (isTauriRuntime()) {
    try {
      const res = await nativeOllamaFetch(`${baseUrl}/api/tags`, {
        method: "GET",
        timeoutMs,
      });
      if (!res.ok) {
        return { available: false, models: [], recommendedModel: null };
      }
      const json = JSON.parse(res.body) as {
        models?: Array<{ name?: string; model?: string }>;
      };
      const models = Array.from(
        new Set(
          (json.models ?? [])
            .map((m) => String(m.name || m.model || "").trim())
            .filter(Boolean)
        )
      );
      return {
        available: models.length > 0,
        models,
        recommendedModel: pickRecommendedModel(models),
      };
    } catch {
      return { available: false, models: [], recommendedModel: null };
    }
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/api/tags`, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      return { available: false, models: [], recommendedModel: null };
    }
    const json = (await res.json()) as {
      models?: Array<{ name?: string; model?: string }>;
    };
    const models = Array.from(
      new Set(
        (json.models ?? [])
          .map((m) => String(m.name || m.model || "").trim())
          .filter(Boolean)
      )
    );
    return {
      available: models.length > 0,
      models,
      recommendedModel: pickRecommendedModel(models),
    };
  } catch {
    return { available: false, models: [], recommendedModel: null };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function callLocalOllama(
  model: string,
  messages: LlmChatMessage[],
  opts: { temperature: number; maxTokens: number; timeoutMs?: number }
): Promise<string> {
  const baseUrl = getOllamaBaseUrl();
  const payload = JSON.stringify({
    model,
    temperature: opts.temperature,
    max_tokens: opts.maxTokens,
    messages,
  });

  if (isTauriRuntime()) {
    const res = await nativeOllamaFetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      body: payload,
      timeoutMs: opts.timeoutMs ?? 45000,
    });
    if (!res.ok) {
      throw new Error(`本机 Ollama 返回 HTTP ${res.status}：${res.body.slice(0, 140)}`);
    }
    const data = JSON.parse(res.body) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("本机 Ollama 返回为空");
    }
    return content;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), opts.timeoutMs ?? 45000);

  try {
    const res = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      signal: controller.signal,
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`本机 Ollama 返回 HTTP ${res.status}：${errText.slice(0, 140)}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error("本机 Ollama 返回为空");
    }
    return content;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function generateKbEntriesWithLocalOllama(
  model: string,
  rawText: string,
  existingEntries: KnowledgeEntry[],
  enforcePersona = true
): Promise<GeneratedKbDraft[]> {
  const rawReply = await callLocalOllama(
    model,
    buildGenerateEntriesMessages(rawText, enforcePersona),
    { temperature: 0.35, maxTokens: 2600, timeoutMs: 45000 }
  );
  return parseGeneratedDrafts(rawReply, existingEntries);
}

export async function expandCacheSynonymsWithLocalOllama(
  model: string,
  record: CachedQaRecord
): Promise<string[]> {
  const rawReply = await callLocalOllama(
    model,
    buildExpandSynonymsMessages(record.question, record.answer, record.locale),
    { temperature: 0.35, maxTokens: 550, timeoutMs: 30000 }
  );
  return parseExpandedSynonyms(rawReply, record.question);
}

export async function refineCacheRecordWithLocalOllama(
  model: string,
  record: CachedQaRecord,
  existingEntries: KnowledgeEntry[]
): Promise<GeneratedKbDraft> {
  const rawReply = await callLocalOllama(model, buildRefineCacheMessages(record), {
    temperature: 0.35,
    maxTokens: 1600,
    timeoutMs: 45000,
  });
  return parseRefinedCacheDraft(rawReply, existingEntries);
}

export async function analyzeCacheAbsorptionsWithLocalOllama(
  model: string,
  cacheItems: CachedQaRecord[],
  entries: KnowledgeEntry[]
): Promise<CacheAbsorptionSuggestion[]> {
  if (cacheItems.length === 0) return [];
  const rawReply = await callLocalOllama(
    model,
    buildCacheAbsorptionMessages(cacheItems, entries),
    { temperature: 0.2, maxTokens: 1800, timeoutMs: 55000 }
  );
  return parseCacheAbsorptionReply(rawReply, cacheItems, entries);
}

export async function analyzeKbDuplicatesWithLocalOllama(
  model: string,
  entries: KnowledgeEntry[]
): Promise<{
  duplicates: KbDuplicateMergeSuggestion[];
  candidatePairsCount: number;
}> {
  const pairs = findLocalDuplicateCandidates(entries, 12);
  if (pairs.length === 0) {
    return { duplicates: [], candidatePairsCount: 0 };
  }
  const rawReply = await callLocalOllama(model, buildKbDedupeMessages(pairs), {
    temperature: 0.2,
    maxTokens: 1400,
    timeoutMs: 55000,
  });
  return {
    duplicates: parseKbDedupeReply(rawReply, entries),
    candidatePairsCount: pairs.length,
  };
}
