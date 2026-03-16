"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

function trySessionStorage<T>(op: () => T, fallback: T): T {
  try {
    return op();
  } catch {
    return fallback;
  }
}

export function useSessionStorage() {
  const getItem = useCallback(<T,>(key: string): T | null => {
    return trySessionStorage(() => {
      const raw = sessionStorage.getItem(key);
      if (raw === null) return null;
      return JSON.parse(raw) as T;
    }, null);
  }, []);

  const getString = useCallback((key: string): string | null => {
    return trySessionStorage(() => sessionStorage.getItem(key), null);
  }, []);

  const setItem = useCallback(<T,>(key: string, value: T) => {
    trySessionStorage(
      () => sessionStorage.setItem(key, JSON.stringify(value)),
      undefined
    );
  }, []);

  const setString = useCallback((key: string, value: string) => {
    trySessionStorage(() => sessionStorage.setItem(key, value), undefined);
  }, []);

  const removeItem = useCallback((key: string) => {
    trySessionStorage(() => sessionStorage.removeItem(key), undefined);
  }, []);

  return useMemo(
    () => ({ getItem, getString, setItem, setString, removeItem }),
    [getItem, getString, setItem, setString, removeItem]
  );
}

export function useDebouncedWrite(delay = 300) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const storage = useSessionStorage();

  const debouncedSetItem = useCallback(
    <T,>(key: string, value: T) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => storage.setItem(key, value), delay);
    },
    [storage, delay]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return useMemo(() => ({ debouncedSetItem }), [debouncedSetItem]);
}
