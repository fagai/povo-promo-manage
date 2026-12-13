import { getRemainingUses, type PromoCode } from "@/types/promo-code";

function parseDateParts(dateStr: string): { y: number; m: number; d: number } | null {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return null;
  return { y, m, d };
}

function formatDateCompact(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

function formatUtcTimestamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const mm = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function buildDescription(item: PromoCode): string {
  const remaining = getRemainingUses(item);
  return [
    `特典: ${item.title}`,
    `残り回数: ${remaining} / ${item.maxUses} 回`,
    "povo プロモコード管理アプリからコードを確認して利用してください。",
  ].join("\n");
}

function getAllDayRange(expiresAt: string): { start: string; end: string } | null {
  const parts = parseDateParts(expiresAt);
  if (!parts) return null;
  const startDate = new Date(parts.y, parts.m - 1, parts.d);
  const endDate = new Date(parts.y, parts.m - 1, parts.d + 1);
  return {
    start: formatDateCompact(startDate),
    end: formatDateCompact(endDate),
  };
}

/** 7日前・前日のリマインダー付き .ics ファイルを生成してダウンロード */
export function downloadPromoCalendarIcs(item: PromoCode): boolean {
  if (!item.expiresAt) return false;
  const range = getAllDayRange(item.expiresAt);
  if (!range) return false;

  const summary = `【povo期限】${item.title}`;
  const description = buildDescription(item);
  const dtStamp = formatUtcTimestamp(new Date());

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//povo-promo-manage//JP",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${item.id}@povo-promo-manage`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;VALUE=DATE:${range.start}`,
    `DTEND;VALUE=DATE:${range.end}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`${summary}（有効期限まであと7日）`)}`,
    "TRIGGER:-P7D",
    "END:VALARM",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(`${summary}（明日が有効期限です）`)}`,
    "TRIGGER:-P1D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([`${lines.join("\r\n")}\r\n`], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `povo-expiry-${item.expiresAt}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return true;
}

/** Google カレンダーの予定作成 URL を生成 */
export function buildGoogleCalendarUrl(item: PromoCode): string | null {
  if (!item.expiresAt) return null;
  const range = getAllDayRange(item.expiresAt);
  if (!range) return null;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `【povo期限】${item.title}`,
    dates: `${range.start}/${range.end}`,
    details: buildDescription(item),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
