import type { PromoCode } from "@/types/promo-code";

const STORAGE_KEY = "povo-promo-codes:v1";

interface ExportEnvelope {
  version: 1;
  exportedAt: string;
  codes: PromoCode[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeDateString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  return trimmed;
}

function normalizePromoCode(raw: unknown): PromoCode | null {
  if (!isRecord(raw)) return null;

  const code = typeof raw.code === "string" ? raw.code.trim() : "";
  if (!code) return null;

  const nowIso = new Date().toISOString();
  const title =
    typeof raw.title === "string" && raw.title.trim()
      ? raw.title.trim()
      : "プロモコード";

  const maxUsesRaw = raw.maxUses;
  const maxUses =
    typeof maxUsesRaw === "number" &&
    Number.isFinite(maxUsesRaw) &&
    maxUsesRaw >= 1
      ? Math.floor(maxUsesRaw)
      : 1;

  const usedCountRaw = raw.usedCount;
  let usedCount =
    typeof usedCountRaw === "number" &&
    Number.isFinite(usedCountRaw) &&
    usedCountRaw >= 0
      ? Math.floor(usedCountRaw)
      : 0;

  if (usedCount > maxUses) {
    usedCount = maxUses;
  }

  const usedHistory = Array.isArray(raw.usedHistory)
    ? raw.usedHistory.filter((item): item is string => typeof item === "string")
    : [];

  return {
    id:
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim()
        : crypto.randomUUID(),
    code,
    title,
    expiresAt: normalizeDateString(raw.expiresAt),
    maxUses,
    usedCount,
    isArchived: Boolean(raw.isArchived),
    usedHistory,
    createdAt:
      typeof raw.createdAt === "string" && raw.createdAt
        ? raw.createdAt
        : nowIso,
    updatedAt:
      typeof raw.updatedAt === "string" && raw.updatedAt
        ? raw.updatedAt
        : nowIso,
  };
}

export function loadPromoCodes(): PromoCode[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizePromoCode)
      .filter((item): item is PromoCode => item !== null);
  } catch {
    return [];
  }
}

export function savePromoCodes(codes: PromoCode[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(codes));
  } catch (error) {
    console.error("Failed to save promo codes to localStorage:", error);
  }
}

export function serializePromoCodes(codes: PromoCode[]): string {
  const payload: ExportEnvelope = {
    version: 1,
    exportedAt: new Date().toISOString(),
    codes,
  };
  return JSON.stringify(payload, null, 2);
}

export function downloadPromoCodesJson(codes: PromoCode[]): void {
  const json = serializePromoCodes(codes);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;

  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `povo-promo-codes-${datePart}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export interface ImportParseResult {
  codes: PromoCode[];
  skippedCount: number;
  error?: string;
}

export function parseImportedPromoCodes(rawText: string): ImportParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      codes: [],
      skippedCount: 0,
      error: "JSONの形式が正しくありません。ファイル内容を確認してください。",
    };
  }

  let rawList: unknown[];
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (isRecord(parsed) && Array.isArray(parsed.codes)) {
    rawList = parsed.codes;
  } else {
    return {
      codes: [],
      skippedCount: 0,
      error: "プロモコード一覧（配列または codes プロパティ）が見つかりませんでした。",
    };
  }

  const codes: PromoCode[] = [];
  let skippedCount = 0;

  for (const entry of rawList) {
    const normalized = normalizePromoCode(entry);
    if (normalized) {
      codes.push(normalized);
    } else {
      skippedCount += 1;
    }
  }

  if (codes.length === 0) {
    return {
      codes: [],
      skippedCount,
      error: "インポート可能なプロモコードが含まれていませんでした。",
    };
  }

  return { codes, skippedCount };
}
