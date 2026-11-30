export type PreferredSlotsTuple = [string, string, string];

/**
 * 空でない候補値のみを上（インデックス 0 -> 1 -> 2）へ詰めて 3枠タプルに正規化する。
 */
export function compactPreferredSlots(slots: readonly string[]): PreferredSlotsTuple {
  const filled = slots.map((s) => s.trim()).filter(Boolean).slice(0, 3);
  return [filled[0] ?? '', filled[1] ?? '', filled[2] ?? ''];
}

/**
 * 候補チップのトグル操作：
 * - 既に選択済みなら削除して残りを上へ自動圧縮（第2→第1, 第3→第2）する。
 * - 未選択なら空いている最も上の枠（第1希望 → 第2希望 → 第3希望）へ順番に追加する。
 * - 3枠すべて埋まっている場合、既存の順序を壊さずそのまま返す。
 */
export function togglePreferredSlotChip(
  current: PreferredSlotsTuple,
  label: string,
): PreferredSlotsTuple {
  const clean = label.trim();
  if (!clean) return compactPreferredSlots(current);

  const compacted = compactPreferredSlots(current);
  const existingIdx = compacted.findIndex((s) => s === clean);
  if (existingIdx >= 0) {
    const remaining = compacted.filter((_, i) => i !== existingIdx);
    return compactPreferredSlots(remaining);
  }

  return addPreferredSlot(compacted, clean);
}

/**
 * 空いている最も上の枠（第1→第2→第3希望）へ候補を追加する（重複・満杯時はそのまま）。
 */
export function addPreferredSlot(
  current: PreferredSlotsTuple,
  label: string,
): PreferredSlotsTuple {
  const clean = label.trim();
  if (!clean) return compactPreferredSlots(current);

  const compacted = compactPreferredSlots(current);
  if (compacted.includes(clean)) return compacted;

  const emptyIdx = compacted.findIndex((s) => !s);
  if (emptyIdx < 0) return compacted;

  const next: PreferredSlotsTuple = [compacted[0], compacted[1], compacted[2]];
  next[emptyIdx as 0 | 1 | 2] = clean;
  return next;
}

/**
 * 指定インデックス（0 | 1 | 2）の希望枠を1クリック削除し、下の枠を自動で上へ詰める。
 */
export function removePreferredSlotAt(
  current: PreferredSlotsTuple,
  index: 0 | 1 | 2,
): PreferredSlotsTuple {
  const remaining = current.filter((_, i) => i !== index);
  return compactPreferredSlots(remaining);
}

/**
 * すべての希望枠（第1〜第3希望）をリセットする。
 */
export function clearAllPreferredSlots(): PreferredSlotsTuple {
  return ['', '', ''];
}
