import { useEffect, useState } from 'react';

export function useNow(interval = 250) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval);
    return () => window.clearInterval(id);
  }, [interval]);
  return now;
}

/**
 * Keeps a local clock aligned with the server's `serverTime` so countdowns
 * stay correct when the client machine's clock is off.
 */
export function useServerNow(serverTime?: number | null, interval = 250) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    if (!serverTime) return;
    setOffset(serverTime - Date.now());
  }, [serverTime]);
  const now = useNow(interval);
  return now + offset;
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

export function useReducedMotion() {
  return useMediaQuery('(prefers-reduced-motion: reduce)');
}
