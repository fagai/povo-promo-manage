import {
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Ticket,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildGoogleCalendarUrl,
  downloadPromoCalendarIcs,
} from "@/lib/calendar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import {
  getDaysUntilExpiry,
  getPromoStatus,
  getRemainingUses,
  isPromoUsed,
  type PromoCode,
} from "@/types/promo-code";

interface PromoCardProps {
  item: PromoCode;
  onUseClick: (item: PromoCode) => void;
  onEditClick: (item: PromoCode) => void;
  onToggleUsed: (id: string) => void;
  onDecrementUsage: (id: string) => void;
  onDeleteClick: (item: PromoCode) => void;
}

export function PromoCard({
  item,
  onUseClick,
  onEditClick,
  onToggleUsed,
  onDecrementUsage,
  onDeleteClick,
}: PromoCardProps) {
  const status = getPromoStatus(item);
  const used = isPromoUsed(item);
  const daysLeft = getDaysUntilExpiry(item.expiresAt);
  const remaining = getRemainingUses(item);
  const isExpiringSoon =
    status === "available" && daysLeft !== null && daysLeft >= 0 && daysLeft <= 7;

  const usagePercent =
    item.maxUses > 0
      ? Math.min(100, Math.round((item.usedCount / item.maxUses) * 100))
      : 0;

  return (
    <Card
      className={
        used || status === "expired"
          ? "flex flex-col border-border/70 bg-muted/30 transition-shadow hover:shadow-sm"
          : "flex flex-col transition-shadow hover:shadow-md"
      }
    >
      <CardHeader className="pb-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {status === "available" && !isExpiringSoon && (
              <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                利用可能
              </Badge>
            )}
            {isExpiringSoon && (
              <Badge className="bg-amber-500 text-white hover:bg-amber-500">
                {daysLeft === 0 ? "今日まで" : `あと${daysLeft}日`}
              </Badge>
            )}
            {status === "expired" && (
              <Badge variant="destructive">期限切れ</Badge>
            )}
            {status === "used" && <Badge variant="secondary">使用済み</Badge>}

            {item.maxUses > 1 ? (
              <Badge variant="outline" className="font-normal">
                残り {remaining} / {item.maxUses} 回
              </Badge>
            ) : (
              <Badge variant="outline" className="font-normal">
                1回限り
              </Badge>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="操作メニュー"
                  className="-mt-1 -mr-1.5 text-muted-foreground"
                />
              }
            >
              <MoreHorizontal className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={() => onEditClick(item)}>
                <Pencil className="size-3.5" />
                編集する
              </DropdownMenuItem>
              {item.expiresAt && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      if (downloadPromoCalendarIcs(item)) {
                        toast.success("カレンダーファイル (.ics) を保存しました", {
                          description: "7日前・前日の通知付きで登録できます。",
                        });
                      }
                    }}
                  >
                    <CalendarPlus className="size-3.5" />
                    カレンダー登録 (.ics)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      const url = buildGoogleCalendarUrl(item);
                      if (url) {
                        window.open(url, "_blank", "noopener,noreferrer");
                      }
                    }}
                  >
                    <ExternalLink className="size-3.5" />
                    Google カレンダーで開く
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onToggleUsed(item.id)}>
                {used ? (
                  <>
                    <RotateCcw className="size-3.5" />
                    未使用に戻す
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3.5" />
                    使用済みにする
                  </>
                )}
              </DropdownMenuItem>
              {item.usedCount > 0 && (
                <DropdownMenuItem onClick={() => onDecrementUsage(item.id)}>
                  <Undo2 className="size-3.5" />
                  利用回数を1回戻す
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onDeleteClick(item)}
              >
                <Trash2 className="size-3.5" />
                削除する
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <CardTitle
          className={
            used
              ? "mt-1.5 text-base leading-snug text-muted-foreground line-through"
              : "mt-1.5 text-base leading-snug"
          }
        >
          {item.title}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        {/* 複数回利用コードの進捗バー */}
        {item.maxUses > 1 && (
          <div className="grid gap-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>利用状況</span>
              <span className="tabular-nums">
                {item.usedCount} / {item.maxUses} 回使用
              </span>
            </div>
            <Progress value={usagePercent} />
          </div>
        )}

        {/* 有効期限 */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarClock className="size-3.5 shrink-0" />
          <span>
            有効期限:{" "}
            {item.expiresAt ? (
              <span
                className={
                  status === "expired"
                    ? "font-medium text-destructive"
                    : isExpiringSoon
                      ? "font-medium text-amber-600 dark:text-amber-400"
                      : "text-foreground"
                }
              >
                {item.expiresAt}
              </span>
            ) : (
              "設定なし"
            )}
          </span>
        </div>
      </CardContent>

      <CardFooter className="p-3">
        {status === "available" ? (
          <Button
            onClick={() => onUseClick(item)}
            className="h-10 w-full gap-1.5 sm:h-8"
            size="sm"
          >
            <Ticket className="size-4" />
            利用する
          </Button>
        ) : status === "expired" ? (
          <Button
            variant="outline"
            onClick={() => onUseClick(item)}
            className="h-10 w-full gap-1.5 sm:h-8"
            size="sm"
          >
            <Ticket className="size-4" />
            確認・利用する
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={() => onToggleUsed(item.id)}
            className="h-10 w-full gap-1.5 sm:h-8"
            size="sm"
          >
            <RotateCcw className="size-3.5" />
            未使用に戻す
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
