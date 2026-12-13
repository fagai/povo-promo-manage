import { AlertTriangle, CalendarClock, Copy, Hash } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  getDaysUntilExpiry,
  getRemainingUses,
  isPromoExpired,
  isPromoUsed,
  type PromoCode,
} from "@/types/promo-code";

interface UsePromoDialogProps {
  item: PromoCode | null;
  onOpenChange: (open: boolean) => void;
  onConsume: (id: string) => void;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function UsePromoDialog({
  item,
  onOpenChange,
  onConsume,
}: UsePromoDialogProps) {
  if (!item) {
    return <Dialog open={false} onOpenChange={onOpenChange} />;
  }

  const expired = isPromoExpired(item);
  const used = isPromoUsed(item);
  const daysLeft = getDaysUntilExpiry(item.expiresAt);
  const remaining = getRemainingUses(item);
  const nextUsedCount = Math.min(item.maxUses, item.usedCount + 1);
  const willBecomeExhausted = nextUsedCount >= item.maxUses;

  const handleCopyAndUse = async () => {
    const ok = await copyToClipboard(item.code);
    onConsume(item.id);
    if (ok) {
      toast.success("コードをコピーして利用を記録しました", {
        description: willBecomeExhausted
          ? `${item.title} を使用済みにしました。`
          : `残り ${item.maxUses - nextUsedCount} 回利用できます。`,
      });
    } else {
      toast.warning("利用を記録しましたが、クリップボードへのコピーに失敗しました", {
        description: "コードを手動でコピーしてください。",
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={Boolean(item)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            プロモコードを利用する
          </DialogTitle>
          <DialogDescription>
            内容と残り回数を確認してからコピー・利用してください。
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          {/* 特典情報 */}
          <div className="rounded-lg border bg-muted/40 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-foreground">{item.title}</p>
              {expired && <Badge variant="destructive">期限切れ</Badge>}
              {!expired && used && <Badge variant="secondary">使用済み</Badge>}
            </div>

            <div className="mt-2 rounded-md border bg-background px-3 py-2.5 text-center font-mono text-lg font-semibold tracking-widest text-foreground select-all">
              {item.code}
            </div>
          </div>

          {/* 回数・期限プレビュー */}
          <div className="grid gap-2 rounded-lg border p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Hash className="size-3.5" />
                利用回数
              </span>
              <span className="font-medium">
                {item.usedCount} / {item.maxUses} 回 →{" "}
                <span className="text-primary">
                  {nextUsedCount} / {item.maxUses} 回
                </span>
                {remaining > 0 && (
                  <span className="ml-1 text-muted-foreground">
                    (残り {Math.max(0, item.maxUses - nextUsedCount)} 回)
                  </span>
                )}
              </span>
            </div>

            <Separator />

            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarClock className="size-3.5" />
                有効期限
              </span>
              <span className="font-medium">
                {item.expiresAt ? (
                  <>
                    {item.expiresAt}
                    {daysLeft !== null && (
                      <span
                        className={
                          daysLeft < 0
                            ? "ml-1.5 text-destructive"
                            : daysLeft <= 7
                              ? "ml-1.5 text-amber-600 dark:text-amber-400"
                              : "ml-1.5 text-muted-foreground"
                        }
                      >
                        (
                        {daysLeft < 0
                          ? `${Math.abs(daysLeft)}日超過`
                          : daysLeft === 0
                            ? "今日まで"
                            : `あと${daysLeft}日`}
                        )
                      </span>
                    )}
                  </>
                ) : (
                  "設定なし"
                )}
              </span>
            </div>
          </div>

          {expired && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                このコードは有効期限を過ぎています。povoアプリで適用できない可能性があります。
              </span>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="h-10 sm:h-8"
          >
            キャンセル
          </Button>
          {!used && (
            <Button onClick={handleCopyAndUse} className="h-10 gap-2 sm:h-8">
              <Copy className="size-4" />
              コピーして利用する
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
