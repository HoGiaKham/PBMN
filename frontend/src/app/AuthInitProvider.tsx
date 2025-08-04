'use client'

import { useInitAuth } from '@/hooks/useInitAuth'

export default function AuthInitProvider({ children }: { children: React.ReactNode }) {
	useInitAuth()

	return <>{children}</>
}
