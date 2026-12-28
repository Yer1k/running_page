import { useSyncExternalStore } from 'react';

// Matches Tailwind's `lg` breakpoint, where both themes become one column
const NARROW_QUERY = '(width < 64rem)';

const subscribe = (onStoreChange: () => void) => {
  const media = window.matchMedia(NARROW_QUERY);
  media.addEventListener('change', onStoreChange);
  return () => media.removeEventListener('change', onStoreChange);
};

const getSnapshot = () => window.matchMedia(NARROW_QUERY).matches;

export const useIsNarrow = () =>
  useSyncExternalStore(subscribe, getSnapshot, () => false);
