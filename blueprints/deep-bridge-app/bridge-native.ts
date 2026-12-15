"use client";

export interface BridgeAppInfo {
  isTauri: boolean;
  platform: string;
  version: string;
  hasLauncher: boolean;
}

export interface BridgeCleanupReport {
  upgraded: boolean;
  previousVersion: string | null;
  currentVersion: string;
  cleanedFiles: number;
  freedBytes: number;
  cleanedAtMs: number;
}

export interface BridgeDesktopUpdateCheck {
  available: boolean;
  currentVersion: string;
  latestVersion: string | null;
  notes: string | null;
  pubDate: string | null;
}

export interface BridgeAndroidDownloadResult {
  filePath: string;
  sha256: string;
  bytes: number;
}

export interface BridgeUpdateProgress {
  downloaded: number;
  total: number | null;
  percent: number;
}

interface TauriInternalsLike {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

interface AndroidBridgeLike {
  installApk?: (filePath: string) => string;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternalsLike;
    __DEEP_BRIDGE_APP__?: {
      isTauri?: boolean;
      platform?: string;
      version?: string;
      hasLauncher?: boolean;
    };
    __DEEP_BRIDGE_ANDROID__?: AndroidBridgeLike;
  }
}

export function isTauriRuntime(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(window.__TAURI_INTERNALS__?.invoke || window.__DEEP_BRIDGE_APP__?.isTauri);
}

let cachedBridgeAppInfo: BridgeAppInfo | null = null;

export function getBridgeAppInfo(): BridgeAppInfo | null {
  if (!isTauriRuntime() || typeof window === "undefined") return null;
  const raw = window.__DEEP_BRIDGE_APP__;
  const platform = String(raw?.platform || "unknown");
  const version = String(raw?.version || "0.2.0");
  const hasLauncher =
    typeof raw?.hasLauncher === "boolean" ? raw.hasLauncher : platform === "macos";

  if (
    cachedBridgeAppInfo &&
    cachedBridgeAppInfo.platform === platform &&
    cachedBridgeAppInfo.version === version &&
    cachedBridgeAppInfo.hasLauncher === hasLauncher
  ) {
    return cachedBridgeAppInfo;
  }

  cachedBridgeAppInfo = {
    isTauri: true,
    platform,
    version,
    hasLauncher,
  };
  return cachedBridgeAppInfo;
}

export function getBridgeVersion(): string {
  return getBridgeAppInfo()?.version ?? "0.2.0";
}

export function getBridgePlatform(): string {
  return getBridgeAppInfo()?.platform ?? "web";
}

export function hasBridgeLauncher(): boolean {
  return getBridgeAppInfo()?.hasLauncher ?? false;
}

export async function invokeTauri<T = unknown>(
  cmd: string,
  args?: Record<string, unknown>
): Promise<T> {
  if (typeof window === "undefined" || !window.__TAURI_INTERNALS__?.invoke) {
    throw new Error("Tauri runtime unavailable");
  }
  return window.__TAURI_INTERNALS__.invoke<T>(cmd, args);
}

export async function openExternalUrl(url: string): Promise<void> {
  if (typeof window === "undefined") return;
  const resolved = url.startsWith("/") ? `${window.location.origin}${url}` : url;
  if (isTauriRuntime()) {
    try {
      await invokeTauri("open_external_url", { url: resolved });
      return;
    } catch {
      // Fallback to browser window.open if command is unavailable
    }
  }
  window.open(resolved, "_blank", "noopener,noreferrer");
}

export async function exportJsonFile(
  filename: string,
  data: unknown
): Promise<{ mode: "native" | "share" | "download"; path?: string }> {
  const jsonText = JSON.stringify(data, null, 2);

  if (isTauriRuntime()) {
    try {
      const savedPath = await invokeTauri<string>("save_text_file", {
        filename,
        content: jsonText,
      });
      if (savedPath) {
        return { mode: "native", path: savedPath };
      }
    } catch {
      // Mobile WebView or unsupported platform falls through to share / download
    }
  }

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      const file = new File([jsonText], filename, { type: "application/json" });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return { mode: "share" };
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        return { mode: "share" };
      }
    }
  }

  const blob = new Blob([jsonText], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  return { mode: "download" };
}

export async function returnToBridgeLauncher(): Promise<void> {
  if (!isTauriRuntime() || !hasBridgeLauncher()) return;
  await invokeTauri("open_launcher");
}

export function syncUnreadBadge(count: number): void {
  if (!isTauriRuntime()) return;
  const safeCount = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  void invokeTauri("update_unread_badge", { count: safeCount }).catch(() => {});
}

export async function nativeOllamaFetch(
  url: string,
  init: { method: "GET" | "POST"; body?: string; timeoutMs?: number }
): Promise<{ ok: boolean; status: number; body: string }> {
  return invokeTauri<{ ok: boolean; status: number; body: string }>("proxy_ollama_request", {
    url,
    method: init.method,
    body: init.body ?? null,
    timeoutMs: init.timeoutMs ?? 45000,
  });
}

export async function getCleanupReport(): Promise<BridgeCleanupReport | null> {
  if (!isTauriRuntime()) return null;
  try {
    return await invokeTauri<BridgeCleanupReport>("get_cleanup_report");
  } catch {
    return null;
  }
}

export async function cleanupUpdateCache(): Promise<BridgeCleanupReport> {
  return invokeTauri<BridgeCleanupReport>("cleanup_update_cache");
}

export async function checkDesktopUpdate(): Promise<BridgeDesktopUpdateCheck> {
  return invokeTauri<BridgeDesktopUpdateCheck>("check_desktop_update");
}

export async function installDesktopUpdate(): Promise<void> {
  await invokeTauri("install_desktop_update");
}

export async function downloadAndroidUpdate(params: {
  url: string;
  expectedSha256?: string | null;
  version: string;
}): Promise<BridgeAndroidDownloadResult> {
  return invokeTauri<BridgeAndroidDownloadResult>("download_android_update", {
    url: params.url,
    expectedSha256: params.expectedSha256 ?? null,
    version: params.version,
  });
}

export function triggerAndroidApkInstall(filePath: string): string {
  if (typeof window === "undefined") return "ERROR:no_window";
  const fn = window.__DEEP_BRIDGE_ANDROID__?.installApk;
  if (typeof fn !== "function") {
    return "ERROR:bridge_unavailable";
  }
  return String(fn(filePath));
}

export function listenUpdateProgress(
  listener: (progress: BridgeUpdateProgress) => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    const custom = event as CustomEvent<BridgeUpdateProgress>;
    if (custom.detail && typeof custom.detail.percent === "number") {
      listener(custom.detail);
    }
  };
  window.addEventListener("deep-bridge:update-progress", handler);
  return () => window.removeEventListener("deep-bridge:update-progress", handler);
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .replace(/^bridge-v/i, "")
      .replace(/^v/i, "")
      .split("-")[0]
      .split(".")
      .map((part) => Number.parseInt(part, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function isNewerVersion(latest: string, current: string): boolean {
  return compareSemver(latest, current) > 0;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}
