'use client'

import PageLoader from '@/components/overlay/PageLoadingOverlay'
import { SocketProvider } from '@/context/SocketContext'
import { useAuthStore } from '@/features/auth/stores/useAuthStore'
import { useInitAuth } from '@/hooks/useInitAuth'

export default function Providers({ children }: { children: React.ReactNode }) {
	const { isLoading: isAuthLoading } = useInitAuth()
	const { currentUser } = useAuthStore()

	if (isAuthLoading || !currentUser) {
		return <PageLoader />
	}

	// ✅ chỉ tạo socket sau khi có user
	return <SocketProvider user={currentUser}>{children}</SocketProvider>
}
