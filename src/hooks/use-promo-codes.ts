import { useCallback, useEffect, useState } from "react";
import { loadPromoCodes, savePromoCodes } from "@/lib/storage";
import {
  isPromoUsed,
  type PromoCode,
  type PromoCodeFormValues,
} from "@/types/promo-code";

export function usePromoCodes() {
  const [codes, setCodes] = useState<PromoCode[]>(() => loadPromoCodes());

  useEffect(() => {
    savePromoCodes(codes);
  }, [codes]);

  const addCode = useCallback((values: PromoCodeFormValues) => {
    const nowIso = new Date().toISOString();
    const maxUses = Math.max(1, Math.floor(values.maxUses));

    const newItem: PromoCode = {
      id: crypto.randomUUID(),
      code: values.code.trim(),
      title: values.title.trim(),
      expiresAt: values.expiresAt.trim() || null,
      maxUses,
      usedCount: 0,
      isArchived: false,
      usedHistory: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setCodes((prev) => [newItem, ...prev]);
    return newItem;
  }, []);

  const updateCode = useCallback((id: string, values: PromoCodeFormValues) => {
    const nowIso = new Date().toISOString();
    const maxUses = Math.max(1, Math.floor(values.maxUses));

    setCodes((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const rawUsed =
          values.usedCount !== undefined
            ? Math.max(0, Math.floor(values.usedCount))
            : item.usedCount;
        const usedCount = Math.min(maxUses, rawUsed);
        const shouldClearArchive = item.isArchived && usedCount < maxUses;
        return {
          ...item,
          code: values.code.trim(),
          title: values.title.trim(),
          expiresAt: values.expiresAt.trim() || null,
          maxUses,
          usedCount,
          isArchived: shouldClearArchive ? false : item.isArchived,
          updatedAt: nowIso,
        };
      })
    );
  }, []);

  const deleteCode = useCallback((id: string) => {
    setCodes((prev) => prev.filter((item) => item.id !== id));
  }, []);

  /** 利用を1回記録する */
  const consumeCode = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setCodes((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          usedCount: Math.min(item.maxUses, item.usedCount + 1),
          usedHistory: [nowIso, ...item.usedHistory],
          updatedAt: nowIso,
        };
      })
    );
  }, []);

  /** 利用回数を1回戻す */
  const decrementUsage = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setCodes((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          usedCount: Math.max(0, item.usedCount - 1),
          isArchived: false,
          usedHistory: item.usedHistory.slice(1),
          updatedAt: nowIso,
        };
      })
    );
  }, []);

  /** 使用済み / 未使用を手動で切り替え */
  const toggleUsed = useCallback((id: string) => {
    const nowIso = new Date().toISOString();
    setCodes((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const currentlyUsed = isPromoUsed(item);
        if (currentlyUsed) {
          const nextUsedCount =
            item.usedCount >= item.maxUses
              ? Math.max(0, item.maxUses - 1)
              : item.usedCount;
          return {
            ...item,
            usedCount: nextUsedCount,
            isArchived: false,
            updatedAt: nowIso,
          };
        }

        return {
          ...item,
          usedCount: item.maxUses,
          isArchived: false,
          usedHistory: [nowIso, ...item.usedHistory],
          updatedAt: nowIso,
        };
      })
    );
  }, []);

  /** JSON データをインポートする */
  const importCodes = useCallback(
    (imported: PromoCode[], mode: "merge" | "replace") => {
      if (mode === "replace") {
        setCodes(imported);
        return;
      }

      setCodes((prev) => {
        const map = new Map(prev.map((item) => [item.id, item]));
        for (const item of imported) {
          map.set(item.id, item);
        }
        return Array.from(map.values());
      });
    },
    []
  );

  return {
    codes,
    addCode,
    updateCode,
    deleteCode,
    consumeCode,
    decrementUsage,
    toggleUsed,
    importCodes,
  };
}
