import {
  CalendarPlus,
  FileJson,
  Plus,
  Smartphone,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface GuideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isFirstVisit: boolean;
}

const GUIDE_ITEMS = [
  {
    icon: Plus,
    title: "1. プロモコードを登録",
    description:
      "「新規登録」からコード・特典・利用可能回数・有効期限を登録します。複数枚あるときは「続けて登録」で連続入力できます。",
  },
  {
    icon: Ticket,
    title: "2. 「利用する」でコピー＆回数記録",
    description:
      "カードの「利用する」を押すと確認画面が開きます。「コピーして利用する」でコードのコピーと利用回数の記録をまとめて行えます。",
  },
  {
    icon: CalendarPlus,
    title: "3. 期限をカレンダーに登録",
    description:
      "カードのメニュー（…）や登録直後の通知から、7日前・前日アラート付きでカレンダーに登録できます。",
  },
  {
    icon: FileJson,
    title: "4. 端末内保存＆バックアップ",
    description:
      "データはこのブラウザ（localStorage）に保存されオフラインでも使えます。機種変更時などは「JSON 入出力」からバックアップできます。",
  },
] as const;

export function GuideDialog({
  open,
  onOpenChange,
  isFirstVisit,
}: GuideDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] flex-col overflow-hidden sm:max-w-md">
        <DialogHeader className="shrink-0 pr-6">
          <DialogTitle className="flex items-center gap-2">
            <Smartphone className="size-4 text-primary" />
            povo プロモコード管理の使い方
          </DialogTitle>
          <DialogDescription>
            ホーム画面に追加すると、ギガ切れやオフライン時でもアプリのようにすぐ開けます。
          </DialogDescription>
        </DialogHeader>

        <ol className="min-h-0 flex-1 space-y-2.5 overflow-y-auto py-1">
          {GUIDE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.title}
                className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3"
              >
                <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </div>
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>

        <DialogFooter className="shrink-0">
          <Button
            onClick={() => onOpenChange(false)}
            className="h-10 w-full sm:h-8 sm:w-auto"
          >
            {isFirstVisit ? "はじめる" : "閉じる"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
