"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";

export function useSessionStorage() {
  const getItem = useCallback(<T>(key: string): T | null => {
    const raw = sessionStorage.getItem(key);
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  }, []);

  const getString = useCallback((key: string): string | null => {
    return sessionStorage.getItem(key);
  }, []);

  const setItem = useCallback(<T>(key: string, value: T) => {
    sessionStorage.setItem(key, JSON.stringify(value));
  }, []);

  const setString = useCallback((key: string, value: string) => {
    sessionStorage.setItem(key, value);
  }, []);

  const removeItem = useCallback((key: string) => {
    sessionStorage.removeItem(key);
  }, []);

  return useMemo(
    () => ({ getItem, getString, setItem, setString, removeItem }),
    [getItem, getString, setItem, setString, removeItem],
  );
}

export function useDebouncedWrite(delay = 300) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const storage = useSessionStorage();

  const debouncedSetItem = useCallback(
    <T>(key: string, value: T) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => storage.setItem(key, value), delay);
    },
    [storage, delay],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return useMemo(() => ({ debouncedSetItem }), [debouncedSetItem]);
}
