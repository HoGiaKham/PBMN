// components/RouteLoading.tsx
'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import PageLoader from '../overlay/PageLoader';

export default function RouteLoading() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);
  const [timeoutId, setTimeoutId] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Bắt đầu loading mỗi khi pathname thay đổi
    setLoading(true);

    // Đảm bảo loader hiển thị ít nhất 300ms
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 500);

    setTimeoutId(timeout);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [pathname]);

  return loading ? <PageLoader /> : null;
}
