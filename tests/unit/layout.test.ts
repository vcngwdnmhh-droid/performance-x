import { describe, expect, it } from 'vitest';
import { moveItem, normalizeLayout, setVisibility } from '@/modules/dashboard/layout';

const known = ['a', 'b', 'c'];

describe('dashboard layout', () => {
  it('creates a default layout from known widgets', () => {
    expect(normalizeLayout([], known)).toEqual([
      { id: 'a', visible: true },
      { id: 'b', visible: true },
      { id: 'c', visible: true },
    ]);
  });

  it('keeps user order/visibility, drops unknown + duplicate ids, appends new widgets', () => {
    const stored = [
      { id: 'c', visible: false },
      { id: 'zombie', visible: true },
      { id: 'a', visible: true },
      { id: 'c', visible: true },
    ];
    expect(normalizeLayout(stored, known)).toEqual([
      { id: 'c', visible: false },
      { id: 'a', visible: true },
      { id: 'b', visible: true },
    ]);
  });

  it('moves items and ignores moves past the edges', () => {
    const l = normalizeLayout([], known);
    expect(moveItem(l, 'b', -1).map((i) => i.id)).toEqual(['b', 'a', 'c']);
    expect(moveItem(l, 'a', -1).map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(moveItem(l, 'c', 1).map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(moveItem(l, 'missing', 1)).toEqual(l);
  });

  it('toggles visibility without mutating the input', () => {
    const l = normalizeLayout([], known);
    const next = setVisibility(l, 'b', false);
    expect(next[1]?.visible).toBe(false);
    expect(l[1]?.visible).toBe(true);
  });
});
