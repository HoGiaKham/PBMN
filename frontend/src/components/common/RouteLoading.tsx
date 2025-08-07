'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import PageLoadingOverlay from '../overlay/PageLoadingOverlay';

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
    }, 1000);

    setTimeoutId(timeout);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return loading ? <PageLoadingOverlay /> : null;
}
