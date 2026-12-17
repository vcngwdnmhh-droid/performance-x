import { useState } from 'react';

/** Test double for the vite-plugin-pwa virtual module. */
export function useRegisterSW() {
  const needRefresh = useState(false);
  const offlineReady = useState(false);
  return { needRefresh, offlineReady, updateServiceWorker: async () => undefined };
}
