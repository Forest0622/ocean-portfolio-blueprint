import crypto from "node:crypto";

const ENC_PREFIX = "enc:v1:";

function deriveKey(purpose: string): Buffer {
  const explicitSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  if (explicitSecret) {
    return crypto.createHash("sha256").update(`${purpose}::${explicitSecret}`).digest();
  }
  if (isProd) {
    throw new Error(
      "ADMIN_SESSION_SECRET must be configured in production (refusing insecure fallback)."
    );
  }
  const devSeed =
    process.env.ADMIN_PASSWORD?.trim() || "caelsen-local-dev-secret-change-me";
  return crypto.createHash("sha256").update(`${purpose}::${devSeed}`).digest();
}

export function encryptSecret(plaintext: string): string {
  const trimmed = plaintext.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith(ENC_PREFIX)) return trimmed;

  const key = deriveKey("secret-box");
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(trimmed, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${ENC_PREFIX}${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSecret(stored?: string | null): string {
  if (!stored) return "";
  if (!stored.startsWith(ENC_PREFIX)) return stored.trim();

  try {
    const body = stored.slice(ENC_PREFIX.length);
    const [ivB64, tagB64, dataB64] = body.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return "";

    const key = deriveKey("secret-box");
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return "";
  }
}

export function maskSecret(raw?: string | null): string {
  const clean = (raw ?? "").trim();
  if (!clean) return "";
  if (clean.length <= 8) return "••••••••";
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

export type AdminRole = "owner" | "readonly";

export interface AdminSessionPayload {
  sub: "admin";
  role?: AdminRole;
  iat: number;
  exp: number;
  ver?: number;
}

export function signSessionToken(
  ttlSeconds = 60 * 60 * 24 * 7,
  sessionVersion = 1,
  role: AdminRole = "owner"
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    sub: "admin",
    role,
    iat: now,
    exp: now + ttlSeconds,
    ver: sessionVersion,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", deriveKey("admin-session"))
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token?: string | null): AdminSessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  try {
    const expectedSig = crypto
      .createHmac("sha256", deriveKey("admin-session"))
      .update(encoded)
      .digest("base64url");

    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionPayload;

    const now = Math.floor(Date.now() / 1000);
    if (parsed.sub !== "admin" || typeof parsed.exp !== "number" || parsed.exp <= now) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function signChatTurn(content: string, tsSec = Math.floor(Date.now() / 1000)): string {
  const body = `${tsSec}.${crypto.createHash("sha256").update(content).digest("base64url")}`;
  const mac = crypto
    .createHmac("sha256", deriveKey("chat-turn-v1"))
    .update(body)
    .digest("base64url");
  return `${tsSec}.${mac}`;
}

export function verifyChatTurn(
  content: string,
  sig?: string | null,
  maxAgeSec = 60 * 60 * 24
): boolean {
  if (!sig || !sig.includes(".")) return false;
  const [tsRaw, macRaw] = sig.split(".");
  const tsSec = Number(tsRaw);
  if (!Number.isInteger(tsSec) || !macRaw) return false;

  const nowSec = Math.floor(Date.now() / 1000);
  if (tsSec > nowSec + 60 || nowSec - tsSec > maxAgeSec) {
    return false;
  }

  const body = `${tsSec}.${crypto.createHash("sha256").update(content).digest("base64url")}`;
  const expectedMac = crypto
    .createHmac("sha256", deriveKey("chat-turn-v1"))
    .update(body)
    .digest("base64url");

  const a = Buffer.from(macRaw, "utf8");
  const b = Buffer.from(expectedMac, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signReauthToken(sessionVersion = 1, ttlSeconds = 300): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: "reauth", ver: sessionVersion, iat: now, exp: now + ttlSeconds };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", deriveKey("admin-reauth-v1"))
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyReauthToken(
  token?: string | null
): { ver: number; exp: number } | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  try {
    const expectedSig = crypto
      .createHmac("sha256", deriveKey("admin-reauth-v1"))
      .update(encoded)
      .digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      sub?: string;
      ver?: number;
      exp?: number;
    };
    const now = Math.floor(Date.now() / 1000);
    if (parsed.sub !== "reauth" || typeof parsed.exp !== "number" || parsed.exp <= now) {
      return null;
    }
    return {
      ver: typeof parsed.ver === "number" ? parsed.ver : 1,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function signPreviewToken(ttlSeconds = 900): string {
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: "preview", iat: now, exp: now + ttlSeconds };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", deriveKey("content-preview-v1"))
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyPreviewToken(token?: string | null): boolean {
  if (!token || !token.includes(".")) return false;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return false;
  try {
    const expectedSig = crypto
      .createHmac("sha256", deriveKey("content-preview-v1"))
      .update(encoded)
      .digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return false;
    }
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as {
      sub?: string;
      exp?: number;
    };
    const now = Math.floor(Date.now() / 1000);
    return parsed.sub === "preview" && typeof parsed.exp === "number" && parsed.exp > now;
  } catch {
    return false;
  }
}
