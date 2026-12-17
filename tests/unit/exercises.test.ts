import { describe, expect, it } from 'vitest';
import { BUILTIN_EXERCISES } from '@/modules/exercises/data';
import { exerciseSchema } from '@/validation/training';

describe('built-in exercise library', () => {
  it('has at least 300 exercises', () => {
    expect(BUILTIN_EXERCISES.length).toBeGreaterThanOrEqual(300);
  });

  it('every exercise validates against the schema', () => {
    for (const ex of BUILTIN_EXERCISES) {
      const r = exerciseSchema.safeParse(ex);
      if (!r.success) throw new Error(`${ex.id}: ${r.error.message}`);
    }
  });

  it('ids and names are unique', () => {
    const ids = BUILTIN_EXERCISES.map((e) => e.id);
    expect(ids.filter((n, i) => ids.indexOf(n) !== i)).toEqual([]);
    const names = BUILTIN_EXERCISES.map((e) => e.name.toLowerCase());
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
  });

  it('easier/harder references point to other existing exercises', () => {
    const ids = new Set(BUILTIN_EXERCISES.map((e) => e.id));
    for (const ex of BUILTIN_EXERCISES) {
      for (const ref of [...ex.easier, ...ex.harder]) {
        expect(ids.has(ref), `${ex.id} → ${ref}`).toBe(true);
        expect(ref).not.toBe(ex.id);
      }
    }
  });

  it('no muscle is listed twice and every exercise names a source', () => {
    for (const ex of BUILTIN_EXERCISES) {
      expect(ex.sources.length).toBeGreaterThan(0);
      const all = [...ex.primary, ...ex.secondary];
      expect(new Set(all).size, ex.id).toBe(all.length);
    }
  });
});
