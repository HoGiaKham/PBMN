'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React, { useState } from 'react';
import AuthInitProvider from './AuthInitProvider';

export function Providers({ children }: { children: React.ReactNode }) {
	const [queryClient] = useState(() => new QueryClient())

	return (
		// <AuthInitProvider>
		// </AuthInitProvider>
			<QueryClientProvider client={queryClient}>
				{children}
			</QueryClientProvider>
	)
}
