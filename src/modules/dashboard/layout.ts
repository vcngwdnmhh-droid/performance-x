import type { DashboardItem } from '@/validation/settings';

/**
 * Reconciles a stored dashboard layout with the currently known widgets:
 * keeps the user's order and visibility, drops unknown widgets and appends
 * newly introduced widgets (visible) at the end – so app updates add cards
 * without resetting the user's customisation.
 */
export function normalizeLayout(stored: readonly DashboardItem[], known: readonly string[]): DashboardItem[] {
  const knownSet = new Set(known);
  const seen = new Set<string>();
  const result: DashboardItem[] = [];
  for (const item of stored) {
    if (!knownSet.has(item.id) || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push({ id: item.id, visible: item.visible });
  }
  for (const id of known) if (!seen.has(id)) result.push({ id, visible: true });
  return result;
}

export function moveItem(layout: readonly DashboardItem[], id: string, delta: -1 | 1): DashboardItem[] {
  const index = layout.findIndex((i) => i.id === id);
  const target = index + delta;
  if (index < 0 || target < 0 || target >= layout.length) return [...layout];
  const next = [...layout];
  const [item] = next.splice(index, 1);
  if (item) next.splice(target, 0, item);
  return next;
}

export function setVisibility(layout: readonly DashboardItem[], id: string, visible: boolean): DashboardItem[] {
  return layout.map((i) => (i.id === id ? { ...i, visible } : i));
}
