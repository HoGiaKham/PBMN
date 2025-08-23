import { useEffect, useMemo, useRef } from "react";

export function useDebouncedCallback<T extends (...args: any[]) => void>(
  fn: T,
  delay = 300
) {
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const timer = useRef<number | undefined>(undefined);

  const debounced = useMemo(
    () =>
      ((...args: Parameters<T>) => {
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          fnRef.current(...args);
        }, delay);
      }) as T,
    [delay]
  );

  useEffect(() => () => {
    timer.current && window.clearTimeout(timer.current)
  }, []);

  return debounced;
}
