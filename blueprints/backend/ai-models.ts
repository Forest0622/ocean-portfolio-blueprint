export interface RawModelDescriptor {
  id?: string;
  name?: string;
  supported_endpoint_types?: string[];
}

const NON_CHAT_MODEL_PATTERN =
  /(embed|embedding|whisper|tts|dall-e|moderation|babbage|davinci|realtime|audio-preview|sora|imagen|veo|rerank|transcribe|(?:^|[-_/.])asr(?:[-_/.]|$)|^speech[-_.]|seedance|seedream|seed3d|kling|vidu|pixverse|jimeng|mureka|hailuo|happyhorse|happywan|magi-|[-_](?:i2v|t2v|r2v|i2i|image|video|audio|tts|asr)(?:[-_]|$)|videoedit|avatar)/i;

const CHAT_ENDPOINT_TYPES = new Set([
  "openai",
  "anthropic",
  "gemini",
  "chat",
  "chat-completions",
  "openai-response",
]);

function chatModelPriority(id: string): number {
  const lower = id.toLowerCase();
  if (lower.startsWith("deepseek")) return 0;
  if (lower.startsWith("gpt-")) return 1;
  if (lower.startsWith("claude")) return 2;
  if (lower.startsWith("gemini")) return 3;
  if (lower.startsWith("qwen")) return 4;
  if (lower.startsWith("glm")) return 5;
  if (lower.startsWith("kimi")) return 6;
  if (lower.startsWith("minimax")) return 7;
  if (lower.startsWith("doubao")) return 8;
  return 20;
}

/**
 * Filters out audio/ASR/image/video/embedding/rerank models from an OpenAI-compatible
 * `/models` response and ranks popular chat models first so auto-selection always picks
 * a real conversational model.
 */
export function filterAndRankChatModels(rawItems: RawModelDescriptor[]): string[] {
  const seen = new Set<string>();
  const kept: string[] = [];

  for (const item of rawItems) {
    const rawId = String(item?.id || item?.name || "").trim();
    if (!rawId) continue;
    const cleanId = rawId.replace(/^models\//i, "");
    if (!cleanId || seen.has(cleanId)) continue;

    if (
      Array.isArray(item.supported_endpoint_types) &&
      item.supported_endpoint_types.length > 0
    ) {
      const hasChatEndpoint = item.supported_endpoint_types.some((t) =>
        CHAT_ENDPOINT_TYPES.has(String(t ?? "").trim().toLowerCase())
      );
      if (!hasChatEndpoint) continue;
    }

    if (NON_CHAT_MODEL_PATTERN.test(cleanId)) continue;

    seen.add(cleanId);
    kept.push(cleanId);
  }

  return kept.sort((a, b) => {
    const pa = chatModelPriority(a);
    const pb = chatModelPriority(b);
    if (pa !== pb) return pa - pb;
    return a.localeCompare(b);
  });
}
