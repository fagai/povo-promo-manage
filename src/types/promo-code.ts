export interface PromoCode {
  id: string;
  /** プロモコード文字列 */
  code: string;
  /** 特典内容・タイトル（例: データ使い放題 24時間） */
  title: string;
  /** 有効期限（YYYY-MM-DD、未設定は null） */
  expiresAt: string | null;
  /** 最大利用可能回数（1以上の整数） */
  maxUses: number;
  /** これまでの利用回数（0以上の整数） */
  usedCount: number;
  /** 手動で使用済みにしたか（途中終了用） */
  isArchived: boolean;
  /** 利用履歴（ISO 8601 文字列の配列） */
  usedHistory: string[];
  /** 作成日時（ISO 8601） */
  createdAt: string;
  /** 更新日時（ISO 8601） */
  updatedAt: string;
}

export type PromoStatus = "available" | "used" | "expired";
export type FilterTab = "available" | "used" | "expired" | "all";
export type SortOption =
  | "expiresAsc"
  | "createdDesc"
  | "createdAsc"
  | "remainingDesc"
  | "titleAsc";

export interface PromoCodeFormValues {
  code: string;
  title: string;
  expiresAt: string;
  maxUses: number;
  usedCount?: number;
}

/** 今日の日付をローカルタイムゾーンの YYYY-MM-DD で取得 */
export function getTodayDateString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** 有効期限までの残り日数を計算（0=今日まで、負=期限切れ、null=期限なし） */
export function getDaysUntilExpiry(
  expiresAt: string | null,
  now: Date = new Date()
): number | null {
  if (!expiresAt) return null;
  const [y, m, d] = expiresAt.split("-").map(Number);
  if (!y || !m || !d) return null;

  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expiryStart = new Date(y, m - 1, d);
  const diffMs = expiryStart.getTime() - todayStart.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

/** 使用済み（利用回数上限到達または手動使用済み）かどうか */
export function isPromoUsed(item: PromoCode): boolean {
  return item.isArchived || item.usedCount >= item.maxUses;
}

/** 期限切れかどうか */
export function isPromoExpired(
  item: PromoCode,
  now: Date = new Date()
): boolean {
  const days = getDaysUntilExpiry(item.expiresAt, now);
  return days !== null && days < 0;
}

/** 残り利用回数を取得 */
export function getRemainingUses(item: PromoCode): number {
  if (item.isArchived) return 0;
  return Math.max(0, item.maxUses - item.usedCount);
}

/** 現在のステータスを判定 */
export function getPromoStatus(
  item: PromoCode,
  now: Date = new Date()
): PromoStatus {
  if (isPromoUsed(item)) return "used";
  if (isPromoExpired(item, now)) return "expired";
  return "available";
}
