'use client'

import { useInitAuth } from '@/hooks/useInitAuth'
import { useAuthStore } from '@/features/auth/stores/useAuthStore'
import { useSocketClient } from '@/hooks/useSocketClient'

export default function AuthInitProvider({ children }: { children: React.ReactNode }) {
	const { isLoading: isAuthLoading } = useInitAuth()
	const { currentUser } = useAuthStore()
	const { isConnected: isSocketConnected } = useSocketClient(currentUser)

	const isReady = !isAuthLoading && isSocketConnected

	if (!isReady) {
		// hoặc hiển thị loading spinner
		return <div className="p-6 text-center text-gray-500">Đang khởi tạo phiên làm việc...</div>
	}

	return <>{children}</>
}
