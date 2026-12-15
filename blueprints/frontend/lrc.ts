/**
 * LRC Synced Lyrics parser with smart trim-offset alignment & instrumental break support.
 */

export interface LyricLine {
  time: number; // seconds on trimmed track timeline
  text: string;
  subText?: string; // optional translation line sharing the same timestamp
  isBreak?: boolean; // instrumental / chorus synth break
}

export interface ParsedLyrics {
  lines: LyricLine[];
  offsetAppliedSec: number;
}

const TIMESTAMP_RE = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const OFFSET_TAG_RE = /^\[offset:\s*([+-]?\d+)\s*\]$/i;

export function parseLrc(
  raw: string,
  options?: {
    autoTrimStartSec?: number;
    maxDurationSec?: number;
    extraShiftSec?: number;
  }
): ParsedLyrics {
  const autoTrimStartSec = options?.autoTrimStartSec ?? 10;
  const maxDurationSec = options?.maxDurationSec ?? 215.5;
  const extraShiftSec = options?.extraShiftSec ?? 0;

  const rawEntries: Array<{ time: number; text: string; isBreak: boolean }> = [];
  let explicitOffsetSec: number | null = null;
  let markedTrimmed = false;

  const lines = raw.replace(/\r\n/g, "\n").split("\n");

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (trimmed.toLowerCase().includes("#trimmed")) {
      markedTrimmed = true;
      continue;
    }

    const offsetMatch = trimmed.match(OFFSET_TAG_RE);
    if (offsetMatch) {
      explicitOffsetSec = Number(offsetMatch[1]) / 1000;
      continue;
    }

    TIMESTAMP_RE.lastIndex = 0;
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    while ((match = TIMESTAMP_RE.exec(trimmed)) !== null) {
      const mins = Number(match[1]);
      const secs = Number(match[2]);
      const fracStr = match[3] ?? "0";
      const frac =
        fracStr.length === 3
          ? Number(fracStr) / 1000
          : fracStr.length === 2
            ? Number(fracStr) / 100
            : Number(fracStr) / 10;
      timestamps.push(mins * 60 + secs + frac);
    }

    if (timestamps.length === 0) continue;

    const text = trimmed.replace(TIMESTAMP_RE, "").trim();
    for (const t of timestamps) {
      rawEntries.push({ time: t, text, isBreak: text.length === 0 });
    }
  }

  rawEntries.sort((a, b) => a.time - b.time);
  if (rawEntries.length === 0) {
    return { lines: [], offsetAppliedSec: 0 };
  }

  let shiftSec = 0;
  if (explicitOffsetSec !== null) {
    shiftSec = explicitOffsetSec;
  } else if (!markedTrimmed && autoTrimStartSec > 0) {
    const firstVocal = rawEntries.find((e) => !e.isBreak && e.time >= 3.0);
    if (firstVocal && firstVocal.time >= 12.0) {
      shiftSec = -autoTrimStartSec;
    }
  }
  shiftSec += extraShiftSec;

  const shifted: Array<{ time: number; text: string; isBreak: boolean }> = [];
  for (const entry of rawEntries) {
    const nextTime = entry.time + shiftSec;
    if (nextTime < -0.25 || nextTime > maxDurationSec + 0.5) continue;
    shifted.push({
      time: Math.max(0, nextTime),
      text: entry.text,
      isBreak: entry.isBreak,
    });
  }

  // Merge bilingual lines sharing nearly identical timestamps (<= 0.08s apart)
  const merged: LyricLine[] = [];
  for (const item of shifted) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      !prev.isBreak &&
      !item.isBreak &&
      Math.abs(prev.time - item.time) <= 0.08 &&
      !prev.subText &&
      item.text !== prev.text
    ) {
      prev.subText = item.text;
    } else {
      merged.push({
        time: item.time,
        text: item.text,
        isBreak: item.isBreak,
      });
    }
  }

  return {
    lines: merged,
    offsetAppliedSec: shiftSec,
  };
}

/**
 * Binary search for active lyric index at current playback time.
 */
export function findActiveLyricIndex(lines: LyricLine[], currentTime: number): number {
  if (lines.length === 0) return -1;
  // Tiny 0.08s look-ahead so lyric transition lands right on the vocal attack
  const t = currentTime + 0.08;
  if (t < lines[0].time) return -1;

  let lo = 0;
  let hi = lines.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].time <= t) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

export function findNextVocalLine(lines: LyricLine[], fromIndex: number): LyricLine | null {
  for (let i = Math.max(0, fromIndex + 1); i < lines.length; i++) {
    if (!lines[i].isBreak && lines[i].text) return lines[i];
  }
  return null;
}
