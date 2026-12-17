/**
 * Platform hints (pure, testable). On iPhone/iPad, Safari tabs and the web
 * app on the Home Screen have SEPARATE storage – data entered in one is not
 * visible in the other. Safari may also delete website data after a while.
 */
export function isIosBrowserTab(env: { userAgent: string; platform: string; maxTouchPoints: number; standalone: boolean | undefined; displayModeStandalone: boolean }): boolean {
  const ios = /iPhone|iPad|iPod/.test(env.userAgent) || (env.platform === 'MacIntel' && env.maxTouchPoints > 1);
  const installed = env.standalone === true || env.displayModeStandalone;
  return ios && !installed;
}

export function currentIosBrowserTab(): boolean {
  if (typeof navigator === 'undefined') return false;
  return isIosBrowserTab({
    userAgent: navigator.userAgent,
    platform: navigator.platform,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: (navigator as Navigator & { standalone?: boolean }).standalone,
    displayModeStandalone: typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches,
  });
}
