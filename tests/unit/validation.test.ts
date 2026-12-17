import { describe, expect, it } from 'vitest';
import { emptyProfileInput, parseProfileImport, profileInputSchema } from '@/validation/profile';
import { coerceSettings, defaultSettings, settingsSchema } from '@/validation/settings';

const valid = { ...emptyProfileInput(), name: 'Test', equipment: ['pullup-bar' as const], goals: [{ id: 'pull' as const, priority: 'high' as const }] };

describe('profile validation', () => {
  it('accepts a valid profile and trims the name', () => {
    expect(profileInputSchema.parse({ ...valid, name: '  Test  ' }).name).toBe('Test');
  });

  it('rejects an empty name, unknown equipment and duplicated goals', () => {
    expect(profileInputSchema.safeParse({ ...valid, name: '   ' }).success).toBe(false);
    expect(profileInputSchema.safeParse({ ...valid, equipment: ['laser'] }).success).toBe(false);
    expect(
      profileInputSchema.safeParse({ ...valid, goals: [{ id: 'pull', priority: 'high' }, { id: 'pull', priority: 'low' }] }).success,
    ).toBe(false);
  });

  it('rejects out-of-range numbers instead of clamping silently', () => {
    expect(profileInputSchema.safeParse({ ...valid, sessionsPerWeek: 9 }).success).toBe(false);
    expect(profileInputSchema.safeParse({ ...valid, baseline: { pushUps: -1, pullUps: null, plankSeconds: null } }).success).toBe(false);
    expect(profileInputSchema.safeParse({ ...valid, age: 5 }).success).toBe(false);
  });

  it('keeps missing baseline values as null (never 0)', () => {
    const p = profileInputSchema.parse(valid);
    expect(p.baseline).toEqual({ pushUps: null, pullUps: null, plankSeconds: null });
  });

  it('parses both import file shapes', () => {
    expect(parseProfileImport(valid).name).toBe('Test');
    expect(parseProfileImport({ format: 'performance-x-profile', version: 1, profile: valid }).name).toBe('Test');
    expect(() => parseProfileImport({ format: 'other', profile: valid })).toThrow();
  });

  it('rejects script-like payload fields by schema (unknown keys stripped)', () => {
    const parsed = profileInputSchema.parse({ ...valid, __proto__x: '<script>alert(1)</script>' });
    expect(Object.keys(parsed)).not.toContain('__proto__x');
  });
});

describe('settings validation', () => {
  it('defaults are valid', () => {
    expect(settingsSchema.parse(defaultSettings())).toBeTruthy();
  });

  it('coerces partial / corrupt records field by field', () => {
    const s = coerceSettings({ theme: 'oled', accent: 'neon-pink', motion: 42, coachName: 'Max' });
    expect(s.theme).toBe('oled');
    expect(s.accent).toBe('electric');
    expect(s.motion).toBe('system');
    expect(s.coachName).toBe('Max');
  });

  it('handles null and garbage', () => {
    expect(coerceSettings(null).theme).toBe('performance');
    expect(coerceSettings('x').accent).toBe('electric');
  });
});

describe('documented example files', () => {
  it('docs/profile.example.json is a valid import file', async () => {
    const { readFileSync } = await import('node:fs');
    const raw = JSON.parse(readFileSync('docs/profile.example.json', 'utf-8'));
    expect(parseProfileImport(raw).name).toBe('Beispiel');
  });
});
