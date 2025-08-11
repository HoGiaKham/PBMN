import { useEffect, useState } from 'react';

/**
 * Hook: Delay ẩn loading khi trạng thái isLoading = false
 * @param isLoading - trạng thái loading thực tế
 * @param delayMs - số mili giây delay khi tắt loading (default = 1000ms)
 * @returns visibleLoading - boolean hiển thị loading trong UI
 */
export function useDelayedLoading(isLoading: boolean, delayMs: number = 300): boolean {
  const [visibleLoading, setVisibleLoading] = useState<boolean>(isLoading);

  useEffect(() => {
    if (isLoading) { 
      setVisibleLoading(true);
    } else {
      const timeout = setTimeout(() => {
        setVisibleLoading(false);
      }, delayMs);
      return () => clearTimeout(timeout);
    }
  }, [isLoading, delayMs]);

  return visibleLoading;
}
