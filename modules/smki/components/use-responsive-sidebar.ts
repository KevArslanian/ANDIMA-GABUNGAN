'use client';

import { useCallback, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react';

function subscribe(callback: () => void) {
  const query = window.matchMedia('(min-width: 1024px)');
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}
function desktop() { return window.matchMedia('(min-width: 1024px)').matches; }
function server() { return false; }

export function useResponsiveSidebar(): [boolean, Dispatch<SetStateAction<boolean>>] {
  const isDesktop = useSyncExternalStore(subscribe, desktop, server);
  const [choice, setChoice] = useState<boolean | null>(null);
  const setOpen = useCallback<Dispatch<SetStateAction<boolean>>>((update) => {
    setChoice((previous) => {
      const current = previous ?? isDesktop;
      return typeof update === 'function' ? update(current) : update;
    });
  }, [isDesktop]);
  return [choice ?? isDesktop, setOpen];
}
