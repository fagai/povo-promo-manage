import { useRef, useState } from "react";
import { CheckCircle2, Minus, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PromoCode, PromoCodeFormValues } from "@/types/promo-code";

const CUSTOM_TITLE_VALUE = "__custom__";

const TITLE_PRESET_GROUPS = [
  {
    label: "データ使い放題",
    items: [
      "データ使い放題 (1時間)",
      "データ使い放題 (2時間)",
      "データ使い放題 (6時間)",
      "データ使い放題 (24時間)",
      "データ使い放題 (3日間)",
      "データ使い放題 (7日間)",
    ],
  },
  {
    label: "データボーナス",
    items: [
      "データボーナス 0.3GB (24時間)",
      "データボーナス 0.5GB (24時間)",
      "データボーナス 1GB (7日間)",
      "データボーナス 3GB (30日間)",
    ],
  },
] as const;

const ALL_PRESETS: readonly string[] = TITLE_PRESET_GROUPS.flatMap(
  (group) => group.items
);

interface PromoFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingItem: PromoCode | null;
  onSubmit: (values: PromoCodeFormValues) => void;
}

const EMPTY_VALUES: PromoCodeFormValues = {
  code: "",
  title: "",
  expiresAt: "",
  maxUses: 1,
};

function getInitialValues(editingItem: PromoCode | null): PromoCodeFormValues {
  if (!editingItem) {
    return { ...EMPTY_VALUES };
  }
  return {
    code: editingItem.code,
    title: editingItem.title,
    expiresAt: editingItem.expiresAt ?? "",
    maxUses: editingItem.maxUses,
  };
}

function getInitialPresetSelection(editingItem: PromoCode | null): string {
  if (!editingItem) return "";
  if (ALL_PRESETS.includes(editingItem.title)) {
    return editingItem.title;
  }
  return CUSTOM_TITLE_VALUE;
}

function PromoFormContent({
  editingItem,
  onSubmit,
  onCancel,
}: {
  editingItem: PromoCode | null;
  onSubmit: (values: PromoCodeFormValues, keepOpen: boolean) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<PromoCodeFormValues>(() =>
    getInitialValues(editingItem)
  );
  const [maxUsesText, setMaxUsesText] = useState<string>(() =>
    String(editingItem ? editingItem.maxUses : 1)
  );
  const [usedCountText, setUsedCountText] = useState<string>(() =>
    String(editingItem ? editingItem.usedCount : 0)
  );
  const [titleSelection, setTitleSelection] = useState<string>(() =>
    getInitialPresetSelection(editingItem)
  );
  const [error, setError] = useState<string | null>(null);
  const [addedCount, setAddedCount] = useState(0);
  const codeInputRef = useRef<HTMLInputElement | null>(null);
  const customTitleInputRef = useRef<HTMLInputElement | null>(null);

  const parsedMaxUses = Number.parseInt(maxUsesText, 10);
  const parsedUsedCount = Number.parseInt(usedCountText, 10);
  const isCustomTitle = titleSelection === CUSTOM_TITLE_VALUE;

  const handlePresetChange = (nextValue: string | null) => {
    if (!nextValue) return;
    setTitleSelection(nextValue);
    if (error) setError(null);

    if (nextValue === CUSTOM_TITLE_VALUE) {
      if (ALL_PRESETS.includes(values.title)) {
        setValues((v) => ({ ...v, title: "" }));
      }
      window.requestAnimationFrame(() => {
        customTitleInputRef.current?.focus();
      });
    } else {
      setValues((v) => ({ ...v, title: nextValue }));
    }
  };

  const validateAndSubmit = (keepOpen: boolean) => {
    if (!values.code.trim()) {
      setError("プロモコードを入力してください。");
      codeInputRef.current?.focus();
      return;
    }
    if (!values.title.trim()) {
      setError("特典内容（タイトル）を選択または入力してください。");
      if (isCustomTitle) {
        customTitleInputRef.current?.focus();
      }
      return;
    }
    const maxUsesNum = Number.parseInt(maxUsesText.trim(), 10);
    if (!Number.isFinite(maxUsesNum) || maxUsesNum < 1) {
      setError("利用可能回数は1以上の数値を入力してください。");
      return;
    }

    let usedCountNum: number | undefined;
    if (editingItem) {
      usedCountNum =
        usedCountText.trim() === ""
          ? 0
          : Number.parseInt(usedCountText.trim(), 10);
      if (!Number.isFinite(usedCountNum) || usedCountNum < 0) {
        setError("利用した回数は0以上の数値を入力してください。");
        return;
      }
      if (usedCountNum > maxUsesNum) {
        setError(`利用した回数は利用可能回数（${maxUsesNum}回）以下にしてください。`);
        return;
      }
    }

    setError(null);
    onSubmit(
      {
        ...values,
        maxUses: maxUsesNum,
        ...(editingItem ? { usedCount: usedCountNum } : {}),
      },
      keepOpen
    );

    if (keepOpen) {
      setAddedCount((c) => c + 1);
      // 特典内容・有効期限・回数・メモを引き継ぎ、コード欄のみクリアしてフォーカス
      setValues((v) => ({ ...v, code: "" }));
      window.requestAnimationFrame(() => {
        codeInputRef.current?.focus();
      });
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    validateAndSubmit(false);
  };

  const handleResetAll = () => {
    setValues({ ...EMPTY_VALUES });
    setMaxUsesText("1");
    setTitleSelection("");
    setError(null);
    codeInputRef.current?.focus();
  };

  const stepMaxUses = (delta: number) => {
    const current = Number.isFinite(parsedMaxUses) && parsedMaxUses >= 1 ? parsedMaxUses : 1;
    const next = Math.max(1, current + delta);
    setMaxUsesText(String(next));
    if (editingItem && Number.isFinite(parsedUsedCount) && parsedUsedCount > next) {
      setUsedCountText(String(next));
    }
    if (error) setError(null);
  };

  const stepUsedCount = (delta: number) => {
    const maxLimit =
      Number.isFinite(parsedMaxUses) && parsedMaxUses >= 1 ? parsedMaxUses : 1;
    const current =
      Number.isFinite(parsedUsedCount) && parsedUsedCount >= 0
        ? parsedUsedCount
        : 0;
    const next = Math.min(maxLimit, Math.max(0, current + delta));
    setUsedCountText(String(next));
    if (error) setError(null);
  };

  return (
    <form onSubmit={handleFormSubmit} className="grid gap-4">
      {!editingItem && addedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
          <span className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="size-3.5 shrink-0" />
            {addedCount}件登録済み（特典・回数・期限を引き継ぎ中）
          </span>
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1 underline underline-offset-2 hover:opacity-80"
          >
            <RotateCcw className="size-3" />
            条件をクリア
          </button>
        </div>
      )}

      <div className="grid gap-1.5">
        <Label htmlFor="promo-code">プロモコード *</Label>
        <Input
          ref={codeInputRef}
          id="promo-code"
          value={values.code}
          onChange={(e) => {
            setValues((v) => ({ ...v, code: e.target.value }));
            if (error) setError(null);
          }}
          placeholder="例: POVO2026XXXX"
          className="font-mono tracking-wider"
          autoComplete="off"
          autoFocus
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="promo-title-select">特典内容 / タイトル *</Label>
        <Select value={titleSelection} onValueChange={handlePresetChange}>
          <SelectTrigger
            id="promo-title-select"
            className="h-10 w-full text-base md:h-8 md:text-sm"
          >
            <SelectValue placeholder="特典内容を選択...">
              {titleSelection === CUSTOM_TITLE_VALUE
                ? "その他（自由入力）"
                : titleSelection || (
                    <span className="text-muted-foreground">
                      特典内容を選択...
                    </span>
                  )}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="start">
            {TITLE_PRESET_GROUPS.map((group, groupIndex) => (
              <div key={group.label}>
                {groupIndex > 0 && <SelectSeparator />}
                <SelectGroup>
                  <SelectLabel>{group.label}</SelectLabel>
                  {group.items.map((preset) => (
                    <SelectItem key={preset} value={preset}>
                      {preset}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </div>
            ))}
            <SelectSeparator />
            <SelectGroup>
              <SelectItem value={CUSTOM_TITLE_VALUE}>
                その他（自由入力）
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {isCustomTitle && (
          <Input
            ref={customTitleInputRef}
            id="promo-title"
            value={values.title}
            onChange={(e) => {
              setValues((v) => ({ ...v, title: e.target.value }));
              if (error) setError(null);
            }}
            placeholder="例: データボーナス 10GB (30日間)"
            className="mt-1"
          />
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="promo-max-uses">利用可能回数</Label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => stepMaxUses(-1)}
                disabled={!Number.isFinite(parsedMaxUses) || parsedMaxUses <= 1}
                aria-label="利用可能回数を1減らす"
                className="h-10 w-10 shrink-0 md:h-8 md:w-8"
              >
                <Minus className="size-4" />
              </Button>
              <Input
                id="promo-max-uses"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={maxUsesText}
                placeholder="1"
                className="text-center tabular-nums"
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
                  setMaxUsesText(digitsOnly);
                  if (error) setError(null);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => stepMaxUses(1)}
                aria-label="利用可能回数を1増やす"
                className="h-10 w-10 shrink-0 md:h-8 md:w-8"
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>

          {editingItem && (
            <div className="grid gap-1.5">
              <Label htmlFor="promo-used-count">利用した回数</Label>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => stepUsedCount(-1)}
                  disabled={
                    !Number.isFinite(parsedUsedCount) || parsedUsedCount <= 0
                  }
                  aria-label="利用した回数を1減らす"
                  className="h-10 w-10 shrink-0 md:h-8 md:w-8"
                >
                  <Minus className="size-4" />
                </Button>
                <Input
                  id="promo-used-count"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={usedCountText}
                  placeholder="0"
                  className="text-center tabular-nums"
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
                    setUsedCountText(digitsOnly);
                    if (error) setError(null);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => stepUsedCount(1)}
                  disabled={
                    Number.isFinite(parsedMaxUses) &&
                    Number.isFinite(parsedUsedCount) &&
                    parsedUsedCount >= parsedMaxUses
                  }
                  aria-label="利用した回数を1増やす"
                  className="h-10 w-10 shrink-0 md:h-8 md:w-8"
                >
                  <Plus className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="grid content-start gap-1.5">
          <Label htmlFor="promo-expires">有効期限</Label>
          <Input
            id="promo-expires"
            type="date"
            value={values.expiresAt}
            onChange={(e) =>
              setValues((v) => ({ ...v, expiresAt: e.target.value }))
            }
          />
        </div>
      </div>

      {error && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      )}

      <DialogFooter className="gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="h-10 sm:h-8"
        >
          {addedCount > 0 ? "閉じる" : "キャンセル"}
        </Button>

        {!editingItem && (
          <Button
            type="button"
            variant="secondary"
            onClick={() => validateAndSubmit(true)}
            className="h-10 gap-1.5 sm:h-8"
          >
            <Plus className="size-4" />
            続けて登録
          </Button>
        )}

        <Button type="submit" className="h-10 sm:h-8">
          {editingItem ? "変更を保存" : "登録して閉じる"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function PromoFormDialog({
  open,
  onOpenChange,
  editingItem,
  onSubmit,
}: PromoFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editingItem ? "プロモコードを編集" : "プロモコードを新規登録"}
          </DialogTitle>
          <DialogDescription>
            {editingItem
              ? "コード情報と利用可能回数を変更します。"
              : "「続けて登録」を使うと、特典や有効期限を引き継いだまま次のコードを入力できます。"}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <PromoFormContent
            key={editingItem?.id ?? "new"}
            editingItem={editingItem}
            onSubmit={(values, keepOpen) => {
              onSubmit(values);
              if (!keepOpen) {
                onOpenChange(false);
              }
            }}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
