import { useEffect } from 'react';
import type { Settings } from '@/validation/settings';

/** Mirrors appearance settings to <html> data attributes consumed by the CSS tokens. */
export function useApplyAppearance(settings: Settings) {
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = settings.theme;
    el.dataset.accent = settings.accent;
    el.dataset.motion = settings.motion;
    el.dataset.cards = settings.cardStyle;
    const bg = getComputedStyle(el).getPropertyValue('--px-bg').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#03050a');
  }, [settings.theme, settings.accent, settings.motion, settings.cardStyle]);
}
