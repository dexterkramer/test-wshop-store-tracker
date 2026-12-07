import { useCallback, useEffect, useState } from 'react';

type Result<T> = { data: T | null; loading: boolean; error: Error | null };

// Conserver une référence stable pour les options (constante ou useMemo).
export function useFetch<T>(url: string, options?: RequestInit) {
  const [result, setResult] = useState<Result<T>>({ data: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  const refetch = useCallback(() => setAttempt(n => n + 1), []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const abort = () => controller.abort();
    const signal = options?.signal;
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort);

    async function load() {
      setResult({ data: null, loading: true, error: null });
      try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: T = await response.json();
        if (active) setResult({ data, loading: false, error: null });
      } catch (cause) {
        const error = cause instanceof Error ? cause : new Error(String(cause));
        if (active) setResult({ data: null, loading: false, error });
      }
    }

    void load();
    return () => {
      active = false;
      signal?.removeEventListener('abort', abort);
      abort();
    };
  }, [url, options, attempt]);

  return { ...result, refetch };
}
