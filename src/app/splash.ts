let hidden = false;

/** Fades out and removes the static splash screen from index.html (once). */
export function hideSplash() {
  if (hidden) return;
  hidden = true;
  const el = document.getElementById('px-splash');
  if (!el) return;
  el.classList.add('px-splash-out');
  window.setTimeout(() => el.remove(), 450);
}
