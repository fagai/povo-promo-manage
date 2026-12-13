import { useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileJson,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  downloadPromoCodesJson,
  parseImportedPromoCodes,
  serializePromoCodes,
} from "@/lib/storage";
import type { PromoCode } from "@/types/promo-code";

interface ImportExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  codes: PromoCode[];
  onImport: (imported: PromoCode[], mode: "merge" | "replace") => void;
}

export function ImportExportDialog({
  open,
  onOpenChange,
  codes,
  onImport,
}: ImportExportDialogProps) {
  const [importText, setImportText] = useState("");
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [importError, setImportError] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownload = () => {
    downloadPromoCodesJson(codes);
    toast.success(`${codes.length}件のデータを JSON でエクスポートしました`);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(serializePromoCodes(codes));
      setCopiedJson(true);
      toast.success("JSON テキストをクリップボードにコピーしました");
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      toast.error("クリップボードへのコピーに失敗しました");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setImportText(text);
      setImportError(null);
    } catch {
      setImportError("ファイルの読み込みに失敗しました。");
    } finally {
      e.target.value = "";
    }
  };

  const handleRunImport = () => {
    if (!importText.trim()) {
      setImportError("インポートする JSON ファイルを選択するか、テキストを貼り付けてください。");
      return;
    }

    const result = parseImportedPromoCodes(importText);
    if (result.error) {
      setImportError(result.error);
      return;
    }

    onImport(result.codes, importMode);
    const modeLabel = importMode === "replace" ? "置き換え" : "追加・更新";
    toast.success(`${result.codes.length}件のプロモコードを${modeLabel}しました`, {
      description:
        result.skippedCount > 0
          ? `形式が不正な ${result.skippedCount} 件はスキップされました。`
          : undefined,
    });
    setImportText("");
    setImportError(null);
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setImportError(null);
          setCopiedJson(false);
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileJson className="size-4" />
            JSON インポート / エクスポート
          </DialogTitle>
          <DialogDescription>
            localStorage に保存されたプロモコードのバックアップや、別端末への移行ができます。
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="export" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="export">エクスポート</TabsTrigger>
            <TabsTrigger value="import">インポート</TabsTrigger>
          </TabsList>

          <TabsContent value="export" className="mt-3 grid gap-3">
            <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
              現在登録されている <strong className="text-foreground">{codes.length} 件</strong>{" "}
              のプロモコード（利用回数・履歴を含む）を JSON 形式で出力します。
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                onClick={handleDownload}
                className="flex-1 gap-2"
                disabled={codes.length === 0}
              >
                <Download className="size-4" />
                JSON ファイルを保存
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyJson}
                className="flex-1 gap-2"
                disabled={codes.length === 0}
              >
                {copiedJson ? (
                  <>
                    <Check className="size-4 text-emerald-600" />
                    コピーしました
                  </>
                ) : (
                  <>
                    <Copy className="size-4" />
                    JSON をコピー
                  </>
                )}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="import" className="mt-3 grid gap-3">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="gap-1.5"
              >
                <Upload className="size-3.5" />
                JSON ファイルを選択
              </Button>
              <span className="text-xs text-muted-foreground">
                または下の欄に直接貼り付け
              </span>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="import-json-text">JSON データ</Label>
              <Textarea
                id="import-json-text"
                value={importText}
                onChange={(e) => {
                  setImportText(e.target.value);
                  setImportError(null);
                }}
                placeholder='{"version": 1, "codes": [...]}'
                className="max-h-48 font-mono text-xs"
                rows={6}
              />
            </div>

            <div className="grid gap-2 rounded-lg border p-3">
              <span className="text-xs font-medium">インポート方法</span>
              <div className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === "merge"}
                    onChange={() => setImportMode("merge")}
                    className="accent-primary"
                  />
                  既存データに追加・更新（おすすめ）
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={importMode === "replace"}
                    onChange={() => setImportMode("replace")}
                    className="accent-primary"
                  />
                  既存データをすべて置き換え
                </label>
              </div>
            </div>

            {importError && (
              <div className="flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                <span>{importError}</span>
              </div>
            )}

            <Button type="button" onClick={handleRunImport} className="w-full gap-2">
              <Upload className="size-4" />
              インポートを実行
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
