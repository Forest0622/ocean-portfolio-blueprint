/**
 * Outbound URL & SSRF guard for server-side fetches (AI gateways & webhooks).
 * Blocks non-HTTP(S) schemes, embedded credentials, loopback, link-local,
 * metadata endpoints, and private RFC1918 / IPv6 ULA hostnames.
 */

const PRESET_ALLOWED_HOSTS: Record<string, readonly string[]> = {
  openai: ["api.openai.com"],
  anthropic: ["api.anthropic.com"],
  gemini: ["generativelanguage.googleapis.com"],
  deepseek: ["api.deepseek.com"],
  minimax: ["api.minimaxi.com", "api.minimax.chat"],
  dashscope: ["dashscope.aliyuncs.com", "dashscope-intl.aliyuncs.com"],
};

function isPrivateOrLocalHost(rawHost: string): boolean {
  const host = rawHost.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::" ||
    host === "::1" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".lan") ||
    host.endsWith(".home.arpa")
  ) {
    return true;
  }

  // IPv4 literal checks
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // AWS/GCP/Vercel link-local metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    return false;
  }

  // IPv6 private / link-local / mapped IPv4
  if (host.includes(":")) {
    if (
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("fe80") ||
      host.startsWith("::ffff:")
    ) {
      return true;
    }
  }

  return false;
}

export function validateSafeOutboundUrl(rawUrl: string): {
  ok: boolean;
  url?: URL;
  error?: string;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: "目标地址不是合法的 URL 格式。" };
  }

  const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && !isProd)) {
    return {
      ok: false,
      error: isProd ? "生产环境仅允许使用 HTTPS 外部接口地址。" : "仅支持 http:// 或 https:// 协议。",
    };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "目标地址不允许包含内嵌认证凭据。" };
  }

  if (isPrivateOrLocalHost(parsed.hostname)) {
    return { ok: false, error: "安全策略已拦截本地回环或内网目标地址（SSRF 防护）。" };
  }

  return { ok: true, url: parsed };
}

export function isStoredSecretAllowedForTarget(
  preset: string,
  targetUrl: URL,
  storedAllowedOrigin?: string
): boolean {
  const host = targetUrl.hostname.toLowerCase();
  const presetHosts = PRESET_ALLOWED_HOSTS[preset];
  if (presetHosts) {
    return presetHosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  }

  if (storedAllowedOrigin) {
    try {
      const stored = new URL(storedAllowedOrigin);
      return stored.origin === targetUrl.origin;
    } catch {
      return false;
    }
  }

  return false;
}
