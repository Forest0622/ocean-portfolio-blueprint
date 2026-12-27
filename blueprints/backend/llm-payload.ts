export interface LlmChatMessagePayload {
  role: string;
  content: string;
}

export interface ChatCompletionBodyOptions {
  model: string;
  messages: LlmChatMessagePayload[];
  temperature?: number;
  maxTokens: number;
  stream?: boolean;
  /** Disable hidden chain-of-thought on hybrid thinking models (default: true). */
  disableThinking?: boolean;
  /** Minimum max_tokens floor applied to thinking-capable models to prevent truncation. */
  reasoningMinTokens?: number;
}

export interface BuiltChatCompletionBody {
  payload: Record<string, unknown>;
  hasThinkingToggle: boolean;
  effectiveMaxTokens: number;
}

export interface PostChatCompletionsOptions extends ChatCompletionBodyOptions {
  endpoint: string;
  apiKey: string;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Disable keep-alive reuse to prevent stale serverless socket resets. */
  closeConnection?: boolean;
  /** Retry once on transient socket/network errors (safe for non-streaming probes). */
  retryTransientSocket?: boolean;
}

export interface UpstreamFetchRetryOptions {
  maxAttempts?: number;
  timeoutMs?: number;
  retryableStatuses?: number[];
  baseDelayMs?: number;
  closeConnection?: boolean;
}

export interface PostChatCompletionsResult {
  res: Response;
  effectiveMaxTokens: number;
  retriedWithoutThinking: boolean;
}

export interface CacheabilityCheckInput {
  question: string;
  reply: string;
  finishReason?: string | null;
  streamInterrupted?: boolean;
}

export interface CacheabilityCheckResult {
  cacheable: boolean;
  reason?: string;
}

const THINKING_CAPABLE_MODEL_RE =
  /(?:deepseek[-_.]?(?:flash|reasoner|r1|v4)|\b(?:o1|o3|o4-mini)\b|qwen3|gemini-2\.5|gemini-3|glm-(?:4\.5|z1)|thinking|reasoner)/i;

const DEEPSEEK_THINKING_TOGGLE_MODEL_RE =
  /deepseek[-_.]?(?:flash|v4|v3\.2|v3\.1)/i;

const TRAILING_DECORATION_RE =
  /[\s\p{Extended_Pictographic}\uFE0F\u200D]+$/u;

const INCOMPLETE_TRAILING_PUNCT_RE = /[:：、,，；;\-—…(（[【]$/;

const PURE_PERSONA_INTRO_ZH_RE =
  /^(?:嗨|你好|哈喽|你好呀|嗨呀|hi|hello|hey)?[\s!！，,~～]*我是\s*caelsen(?:[（(][^）)]+[）)])?\s*的\s*ai\s*(?:数字)?分身[\s!！。.~～]*$/i;

const PURE_PERSONA_INTRO_EN_RE =
  /^(?:hi|hello|hey)?[\s!,~]*i['’]?m\s+caelsen['’]?s\s+ai\s*(?:digital\s+)?twin[\s!.~]*$/i;

export const MAX_ALLOWED_TOKENS = 8192;
export const DEFAULT_CHAT_MAX_TOKENS = 2048;

export function isThinkingCapableModel(model: string): boolean {
  return THINKING_CAPABLE_MODEL_RE.test(model.trim());
}

export function supportsDeepSeekThinkingToggle(model: string): boolean {
  return DEEPSEEK_THINKING_TOGGLE_MODEL_RE.test(model.trim());
}

export function resolveEffectiveMaxTokens(
  model: string,
  requestedMaxTokens: number,
  reasoningFloor = DEFAULT_CHAT_MAX_TOKENS
): number {
  const safeRequested = Number.isFinite(requestedMaxTokens)
    ? Math.max(80, Math.min(MAX_ALLOWED_TOKENS, Math.round(requestedMaxTokens)))
    : DEFAULT_CHAT_MAX_TOKENS;

  if (isThinkingCapableModel(model)) {
    const safeFloor = Math.max(80, Math.min(MAX_ALLOWED_TOKENS, Math.round(reasoningFloor)));
    return Math.max(safeRequested, safeFloor);
  }

  return safeRequested;
}

export function buildChatCompletionBody(
  options: ChatCompletionBodyOptions
): BuiltChatCompletionBody {
  const effectiveMaxTokens = resolveEffectiveMaxTokens(
    options.model,
    options.maxTokens,
    options.reasoningMinTokens ?? DEFAULT_CHAT_MAX_TOKENS
  );

  const payload: Record<string, unknown> = {
    model: options.model,
    max_tokens: effectiveMaxTokens,
    messages: options.messages,
  };

  if (typeof options.temperature === "number" && Number.isFinite(options.temperature)) {
    payload.temperature = options.temperature;
  }

  if (options.stream) {
    payload.stream = true;
  }

  const hasThinkingToggle =
    options.disableThinking !== false && supportsDeepSeekThinkingToggle(options.model);

  if (hasThinkingToggle) {
    payload.thinking = { type: "disabled" };
  }

  return {
    payload,
    hasThinkingToggle,
    effectiveMaxTokens,
  };
}

function extractErrorCauseDetails(err: unknown): { code?: string; message?: string } {
  if (!err || typeof err !== "object") return {};
  const record = err as { code?: unknown; message?: unknown; cause?: unknown };
  const cause = record.cause && typeof record.cause === "object"
    ? (record.cause as { code?: unknown; message?: unknown; cause?: unknown })
    : undefined;
  const nestedCause = cause?.cause && typeof cause.cause === "object"
    ? (cause.cause as { code?: unknown; message?: unknown })
    : undefined;

  const code =
    (typeof nestedCause?.code === "string" && nestedCause.code) ||
    (typeof cause?.code === "string" && cause.code) ||
    (typeof record.code === "string" && record.code) ||
    undefined;
  const message =
    (typeof nestedCause?.message === "string" && nestedCause.message) ||
    (typeof cause?.message === "string" && cause.message) ||
    (typeof record.message === "string" && record.message) ||
    undefined;

  return { code, message };
}

export function isTransientFetchError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const name = (err as { name?: unknown }).name;
  if (name === "AbortError" || name === "TimeoutError") return true;
  const { code, message } = extractErrorCauseDetails(err);
  const combined = `${code ?? ""} ${message ?? ""} ${(err as { message?: string }).message ?? ""}`;
  return /fetch failed|UND_ERR_SOCKET|UND_ERR_CONNECT_TIMEOUT|UND_ERR_HEADERS_TIMEOUT|UND_ERR_BODY_TIMEOUT|ECONNRESET|ETIMEDOUT|ECONNREFUSED|EPIPE|EAI_AGAIN|other side closed|socket hang up|terminated/i.test(
    combined
  );
}

export function formatUpstreamFetchError(err: unknown): string {
  const { code, message } = extractErrorCauseDetails(err);
  const topName = err instanceof Error ? err.name : "";
  const topMsg = err instanceof Error ? err.message : "";
  const combined = `${topName} ${code ?? ""} ${message ?? ""} ${topMsg}`;

  if (/AbortError|TimeoutError|ETIMEDOUT|UND_ERR_CONNECT_TIMEOUT|UND_ERR_HEADERS_TIMEOUT/i.test(combined)) {
    return `上游接口响应超时（${code || "TIMEOUT"}），请稍后重试`;
  }
  if (/UND_ERR_SOCKET|ECONNRESET|EPIPE|other side closed|socket hang up/i.test(combined)) {
    return `上游连接被对端断开（${code || "SOCKET_CLOSED"}），请重试或检查中转站稳定性`;
  }
  if (/ENOTFOUND|EAI_AGAIN/i.test(combined)) {
    return `域名解析失败（${code || "DNS_ERROR"}），请检查 API Base URL 是否拼写正确`;
  }
  if (/CERT_|ERR_TLS|DEPTH_ZERO_SELF_SIGNED/i.test(combined)) {
    return `上游 HTTPS 证书校验失败（${code || "TLS_ERROR"}）`;
  }
  if (code) {
    return `${message || topMsg || "网络请求失败"}（${code}）`;
  }
  return message || topMsg || "连接超时或网络异常";
}

/**
 * Performs an upstream HTTP fetch with `Connection: close` (avoiding stale
 * keep-alive sockets on warm Vercel serverless instances) and automatic short-backoff
 * retries for transient socket resets or 502/503/504 gateway hiccups.
 */
export async function fetchWithUpstreamRetry(
  url: string,
  init: RequestInit = {},
  options: UpstreamFetchRetryOptions = {}
): Promise<Response> {
  const maxAttempts = Math.max(1, Math.min(4, options.maxAttempts ?? 3));
  const timeoutMs = Math.max(2000, options.timeoutMs ?? 12_000);
  const retryableStatuses = new Set(options.retryableStatuses ?? [502, 503, 504]);
  const baseDelayMs = Math.max(0, options.baseDelayMs ?? 250);
  const closeConnection = options.closeConnection !== false;

  const headers = new Headers(init.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  if (closeConnection && !headers.has("Connection")) {
    headers.set("Connection", "close");
  }

  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    if (init.signal?.aborted) {
      throw init.signal.reason ?? new DOMException("The operation was aborted.", "AbortError");
    }

    const attemptController = new AbortController();
    const timer = setTimeout(() => attemptController.abort(), timeoutMs);
    const onParentAbort = () => attemptController.abort();
    init.signal?.addEventListener("abort", onParentAbort, { once: true });

    try {
      const res = await fetch(url, {
        ...init,
        headers,
        signal: attemptController.signal,
      });
      clearTimeout(timer);
      init.signal?.removeEventListener("abort", onParentAbort);

      if (attempt < maxAttempts && retryableStatuses.has(res.status)) {
        await res.body?.cancel().catch(() => {});
        if (baseDelayMs > 0) {
          await new Promise((r) => setTimeout(r, baseDelayMs * attempt));
        }
        continue;
      }
      return res;
    } catch (err) {
      clearTimeout(timer);
      init.signal?.removeEventListener("abort", onParentAbort);
      lastErr = err;

      // Never retry if the caller explicitly cancelled the parent signal
      if (init.signal?.aborted) {
        throw err;
      }
      if (attempt < maxAttempts && isTransientFetchError(err)) {
        if (baseDelayMs > 0) {
          await new Promise((r) => setTimeout(r, baseDelayMs * attempt));
        }
        continue;
      }
      throw err;
    }
  }

  throw lastErr;
}

/**
 * Posts to an OpenAI-compatible chat completions endpoint with thinking-model
 * token protection and automatic fallback if a relay rejects `thinking`.
 */
export async function postChatCompletions(
  options: PostChatCompletionsOptions
): Promise<PostChatCompletionsResult> {
  const { payload, hasThinkingToggle, effectiveMaxTokens } = buildChatCompletionBody(options);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${options.apiKey}`,
    ...(options.closeConnection ? { Connection: "close" } : {}),
    ...(options.headers ?? {}),
  };

  const doPost = (bodyObj: Record<string, unknown>) => {
    const reqInit: RequestInit = {
      method: "POST",
      headers,
      body: JSON.stringify(bodyObj),
      signal: options.signal,
    };
    if (options.retryTransientSocket) {
      return fetchWithUpstreamRetry(options.endpoint, reqInit, {
        maxAttempts: 2,
        timeoutMs: 18_000,
        retryableStatuses: [502, 503, 504],
        closeConnection: options.closeConnection !== false,
      });
    }
    return fetch(options.endpoint, reqInit);
  };

  const firstRes = await doPost(payload);

  if (
    !firstRes.ok &&
    hasThinkingToggle &&
    (firstRes.status === 400 || firstRes.status === 422)
  ) {
    // Release the first body before retrying without the non-standard `thinking` field
    await firstRes.body?.cancel().catch(() => {});
    const fallbackPayload = { ...payload };
    delete fallbackPayload.thinking;

    const retryRes = await doPost(fallbackPayload);

    return {
      res: retryRes,
      effectiveMaxTokens,
      retriedWithoutThinking: true,
    };
  }

  return {
    res: firstRes,
    effectiveMaxTokens,
    retriedWithoutThinking: false,
  };
}

/**
 * Guards Tier-2 QA cache from storing truncated, interrupted, or stub-only
 * cloud replies (for example, when reasoning tokens exhaust max_tokens).
 */
export function isCacheableCloudReply(
  input: CacheabilityCheckInput
): CacheabilityCheckResult {
  if (input.streamInterrupted) {
    return { cacheable: false, reason: "stream_interrupted" };
  }

  const normalizedFinish = (input.finishReason ?? "").trim().toLowerCase();
  if (normalizedFinish === "length" || normalizedFinish === "max_tokens") {
    return { cacheable: false, reason: "truncated_max_tokens" };
  }

  const question = input.question.trim();
  const reply = input.reply.trim();

  if (question.length < 4) {
    return { cacheable: false, reason: "question_too_short" };
  }

  if (reply.length < 18) {
    return { cacheable: false, reason: "reply_too_short" };
  }

  if (PURE_PERSONA_INTRO_ZH_RE.test(reply) || PURE_PERSONA_INTRO_EN_RE.test(reply)) {
    return { cacheable: false, reason: "greeting_stub_only" };
  }

  const fenceMatches = reply.match(/```/g);
  if (fenceMatches && fenceMatches.length % 2 !== 0) {
    return { cacheable: false, reason: "unclosed_code_block" };
  }

  const strippedTail = reply.replace(TRAILING_DECORATION_RE, "");
  if (strippedTail && INCOMPLETE_TRAILING_PUNCT_RE.test(strippedTail)) {
    return { cacheable: false, reason: "incomplete_trailing_punctuation" };
  }

  return { cacheable: true };
}
