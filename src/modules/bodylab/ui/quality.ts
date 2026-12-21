/** Graphics level of the 3D views. Kept free of Three.js, so pages can use it without loading 3D code. */
export type Quality = 'performance' | 'balanced' | 'ultra';

/** Resolves "Automatisch" from cheap device hints; the user can always override it in the settings. */
export function resolveQuality(setting: 'auto' | Quality): Quality {
  if (setting !== 'auto') return setting;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const weak = (nav.deviceMemory !== undefined && nav.deviceMemory <= 3) || (nav.hardwareConcurrency ?? 4) <= 3;
  return weak ? 'performance' : 'balanced';
}
