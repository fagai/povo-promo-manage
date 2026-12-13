import { useMemo, useState, useSyncExternalStore } from "react";
import {
  ArrowUpDown,
  CircleHelp,
  FileJson,
  Plus,
  Sparkles,
  Ticket,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { GuideDialog } from "@/components/guide-dialog";
import { ImportExportDialog } from "@/components/import-export-dialog";
import { PromoCard } from "@/components/promo-card";
import { PromoFormDialog } from "@/components/promo-form-dialog";
import { UsePromoDialog } from "@/components/use-promo-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Toaster } from "@/components/ui/sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePromoCodes } from "@/hooks/use-promo-codes";
import { downloadPromoCalendarIcs } from "@/lib/calendar";
import {
  getDaysUntilExpiry,
  getPromoStatus,
  getRemainingUses,
  isPromoUsed,
  type FilterTab,
  type PromoCode,
  type PromoCodeFormValues,
  type SortOption,
} from "@/types/promo-code";

const SORT_LABELS: Record<SortOption, string> = {
  expiresAsc: "有効期限が近い順",
  createdDesc: "登録が新しい順",
  createdAsc: "登録が古い順",
  remainingDesc: "残り回数が多い順",
  titleAsc: "特典タイトル順",
};

function sortPromoCodes(list: PromoCode[], sort: SortOption): PromoCode[] {
  return [...list].sort((a, b) => {
    switch (sort) {
      case "expiresAsc": {
        if (a.expiresAt && b.expiresAt) {
          const cmp = a.expiresAt.localeCompare(b.expiresAt);
          if (cmp !== 0) return cmp;
        } else if (a.expiresAt) {
          return -1;
        } else if (b.expiresAt) {
          return 1;
        }
        return b.createdAt.localeCompare(a.createdAt);
      }
      case "createdDesc":
        return b.createdAt.localeCompare(a.createdAt);
      case "createdAsc":
        return a.createdAt.localeCompare(b.createdAt);
      case "remainingDesc": {
        const diff = getRemainingUses(b) - getRemainingUses(a);
        if (diff !== 0) return diff;
        return b.createdAt.localeCompare(a.createdAt);
      }
      case "titleAsc":
        return a.title.localeCompare(b.title, "ja");
    }
  });
}

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot() {
  return navigator.onLine;
}

function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    () => true
  );
}

const GUIDE_SEEN_KEY = "povo-promo-guide-seen:v1";

function hasSeenGuide(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_SEEN_KEY) === "1";
  } catch {
    return true;
  }
}

function markGuideAsSeen(): void {
  try {
    window.localStorage.setItem(GUIDE_SEEN_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const {
    codes,
    addCode,
    updateCode,
    deleteCode,
    consumeCode,
    decrementUsage,
    toggleUsed,
    importCodes,
  } = usePromoCodes();

  const [filterTab, setFilterTab] = useState<FilterTab>("available");
  const [sortOption, setSortOption] = useState<SortOption>("expiresAsc");

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PromoCode | null>(null);
  const [usingItemId, setUsingItemId] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<PromoCode | null>(null);
  const [importExportOpen, setImportExportOpen] = useState(false);
  const [isFirstVisit, setIsFirstVisit] = useState(() => !hasSeenGuide());
  const [guideOpen, setGuideOpen] = useState(() => !hasSeenGuide());

  const handleGuideOpenChange = (open: boolean) => {
    setGuideOpen(open);
    if (!open && isFirstVisit) {
      markGuideAsSeen();
      setIsFirstVisit(false);
    }
  };

  const usingItem = useMemo(
    () => (usingItemId ? codes.find((c) => c.id === usingItemId) ?? null : null),
    [codes, usingItemId]
  );

  const counts = useMemo(() => {
    let available = 0;
    let used = 0;
    let expired = 0;
    let expiringSoon = 0;

    for (const item of codes) {
      const status = getPromoStatus(item);
      if (status === "available") {
        available += 1;
        const days = getDaysUntilExpiry(item.expiresAt);
        if (days !== null && days >= 0 && days <= 7) {
          expiringSoon += 1;
        }
      } else if (status === "used") {
        used += 1;
      } else {
        expired += 1;
      }
    }

    return {
      all: codes.length,
      available,
      used,
      expired,
      expiringSoon,
    };
  }, [codes]);

  const filteredAndSorted = useMemo(() => {
    const filtered = codes.filter(
      (item) => filterTab === "all" || getPromoStatus(item) === filterTab
    );
    return sortPromoCodes(filtered, sortOption);
  }, [codes, filterTab, sortOption]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (item: PromoCode) => {
    setEditingItem(item);
    setFormOpen(true);
  };

  const handleFormSubmit = (values: PromoCodeFormValues) => {
    if (editingItem) {
      updateCode(editingItem.id, values);
      toast.success("プロモコードを更新しました");
    } else {
      const created = addCode(values);
      toast.success("プロモコードを登録しました", {
        action: created.expiresAt
          ? {
              label: "カレンダー登録",
              onClick: () => {
                downloadPromoCalendarIcs(created);
              },
            }
          : undefined,
      });
    }
  };

  const handleToggleUsed = (id: string) => {
    const target = codes.find((c) => c.id === id);
    if (!target) return;
    const wasUsed = isPromoUsed(target);
    toggleUsed(id);
    toast.info(wasUsed ? "未使用に戻しました" : "使用済みにしました");
  };

  const handleDecrementUsage = (id: string) => {
    decrementUsage(id);
    toast.info("利用回数を1回戻しました");
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    deleteCode(deletingItem.id);
    toast.success("プロモコードを削除しました");
    setDeletingItem(null);
  };

  return (
    <div className="min-h-svh bg-background text-foreground">
      {/* ヘッダー */}
      <header className="sticky top-0 z-30 border-b bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Ticket className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-base leading-tight font-semibold tracking-tight sm:text-lg">
                  povo プロモコード管理
                </h1>
                {!isOnline && (
                  <Badge
                    variant="outline"
                    className="shrink-0 gap-1 border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300"
                  >
                    <WifiOff className="size-3" />
                    オフライン
                  </Badge>
                )}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                オフライン対応・回数管理
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setGuideOpen(true)}
              className="h-9 w-9 text-muted-foreground sm:h-8 sm:w-8"
              aria-label="使い方を見る"
            >
              <CircleHelp className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setImportExportOpen(true)}
              className="h-9 gap-1.5 sm:h-8"
              aria-label="JSON インポート / エクスポート"
            >
              <FileJson className="size-4" />
              <span className="hidden sm:inline">JSON 入出力</span>
            </Button>
            <Button
              size="sm"
              onClick={handleOpenCreate}
              className="hidden gap-1.5 sm:inline-flex"
            >
              <Plus className="size-4" />
              <span>新規登録</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-5 px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:py-6">
        {/* サマリー */}
        <section className="grid grid-cols-3 gap-2 sm:gap-3">
          <Card className="py-0">
            <CardContent className="px-2.5 py-2 text-center sm:px-3.5 sm:py-3 sm:text-left">
              <p className="truncate text-[10px] text-muted-foreground sm:text-xs">
                利用可能
              </p>
              <p className="mt-0.5 text-lg leading-tight font-bold tabular-nums sm:mt-1 sm:text-2xl">
                {counts.available}
                <span className="ml-0.5 text-[10px] font-normal text-muted-foreground sm:ml-1 sm:text-xs">
                  件
                </span>
              </p>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardContent className="px-2.5 py-2 text-center sm:px-3.5 sm:py-3 sm:text-left">
              <p className="truncate text-[10px] text-muted-foreground sm:text-xs">
                7日以内
              </p>
              <p
                className={
                  counts.expiringSoon > 0
                    ? "mt-0.5 text-lg leading-tight font-bold text-amber-600 tabular-nums sm:mt-1 sm:text-2xl dark:text-amber-400"
                    : "mt-0.5 text-lg leading-tight font-bold tabular-nums sm:mt-1 sm:text-2xl"
                }
              >
                {counts.expiringSoon}
                <span className="ml-0.5 text-[10px] font-normal text-muted-foreground sm:ml-1 sm:text-xs">
                  件
                </span>
              </p>
            </CardContent>
          </Card>

          <Card className="py-0">
            <CardContent className="px-2.5 py-2 text-center sm:px-3.5 sm:py-3 sm:text-left">
              <p className="truncate text-[10px] text-muted-foreground sm:text-xs">
                使用済み
              </p>
              <p className="mt-0.5 text-lg leading-tight font-bold text-muted-foreground tabular-nums sm:mt-1 sm:text-2xl">
                {counts.used}
                <span className="ml-0.5 text-[10px] font-normal sm:ml-1 sm:text-xs">
                  件
                </span>
              </p>
            </CardContent>
          </Card>
        </section>

        {/* フィルター & ソート */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:overflow-visible md:px-0">
              <Tabs
                value={filterTab}
                onValueChange={(value) => setFilterTab(value as FilterTab)}
              >
                <TabsList className="h-10 w-max min-w-full md:h-8 md:w-auto md:min-w-0">
                  <TabsTrigger value="available" className="gap-1.5 px-2.5">
                    未使用
                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                      {counts.available}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="used" className="gap-1.5 px-2.5">
                    使用済み
                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                      {counts.used}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="expired" className="gap-1.5 px-2.5">
                    期限切れ
                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                      {counts.expired}
                    </Badge>
                  </TabsTrigger>
                  <TabsTrigger value="all" className="gap-1.5 px-2.5">
                    すべて
                    <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                      {counts.all}
                    </Badge>
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <Select
              value={sortOption}
              onValueChange={(value) => {
                if (value) setSortOption(value as SortOption);
              }}
            >
              <SelectTrigger className="h-10 w-full md:h-8 md:w-44">
                <ArrowUpDown className="size-3.5 text-muted-foreground" />
                <SelectValue>{SORT_LABELS[sortOption]}</SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="expiresAsc">有効期限が近い順</SelectItem>
                <SelectItem value="createdDesc">登録が新しい順</SelectItem>
                <SelectItem value="createdAsc">登録が古い順</SelectItem>
                <SelectItem value="remainingDesc">残り回数が多い順</SelectItem>
                <SelectItem value="titleAsc">特典タイトル順</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </section>

        {/* プロモコード一覧 */}
        {filteredAndSorted.length > 0 ? (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAndSorted.map((item) => (
              <PromoCard
                key={item.id}
                item={item}
                onUseClick={(target) => setUsingItemId(target.id)}
                onEditClick={handleOpenEdit}
                onToggleUsed={handleToggleUsed}
                onDecrementUsage={handleDecrementUsage}
                onDeleteClick={setDeletingItem}
              />
            ))}
          </section>
        ) : (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Sparkles className="size-6" />
              </div>
              {codes.length === 0 ? (
                <>
                  <div className="grid gap-1">
                    <p className="font-medium">
                      まだプロモコードが登録されていません
                    </p>
                    <p className="text-xs text-muted-foreground">
                      「新規登録」からコードを追加するか、JSON ファイルからインポートしてください。
                    </p>
                  </div>
                  <div className="mt-1 flex flex-wrap justify-center gap-2">
                    <Button size="sm" onClick={handleOpenCreate} className="gap-1.5">
                      <Plus className="size-4" />
                      最初のコードを登録
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setImportExportOpen(true)}
                      className="gap-1.5"
                    >
                      <FileJson className="size-4" />
                      JSON インポート
                    </Button>
                  </div>
                </>
              ) : (
                <div className="grid gap-1">
                  <p className="font-medium">該当するプロモコードがありません</p>
                  <p className="text-xs text-muted-foreground">
                    別のタブに切り替えて確認してみてください。
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>

      {/* 使い方ガイドダイアログ（初回のみ自動表示） */}
      <GuideDialog
        open={guideOpen}
        onOpenChange={handleGuideOpenChange}
        isFirstVisit={isFirstVisit}
      />

      {/* 新規登録 / 編集ダイアログ */}
      <PromoFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingItem={editingItem}
        onSubmit={handleFormSubmit}
      />

      {/* 利用確認（ワンクッション）ダイアログ */}
      <UsePromoDialog
        item={usingItem}
        onOpenChange={(open) => {
          if (!open) setUsingItemId(null);
        }}
        onConsume={consumeCode}
      />

      {/* JSON インポート / エクスポートダイアログ */}
      <ImportExportDialog
        open={importExportOpen}
        onOpenChange={setImportExportOpen}
        codes={codes}
        onImport={importCodes}
      />

      {/* 削除確認ダイアログ */}
      <AlertDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>プロモコードを削除しますか？</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingItem
                ? `「${deletingItem.title}」(${deletingItem.code}) を削除します。この操作は取り消せません。`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleConfirmDelete}>
              削除する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* モバイル片手操作用 フローティング新規登録ボタン */}
      <Button
        onClick={handleOpenCreate}
        size="lg"
        className="fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-40 h-12 rounded-full px-5 shadow-lg sm:hidden"
        aria-label="プロモコードを新規登録"
      >
        <Plus className="size-5" />
        <span>新規登録</span>
      </Button>

      <Toaster position="top-center" richColors />
    </div>
  );
}
