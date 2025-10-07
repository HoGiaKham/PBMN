"use client"

import { useTheme } from '@/context/ThemeContext'
import { ReactNode, useEffect } from 'react'

export default function Layout({ children }: { children: ReactNode }) {
	const { sidebarCollapsed, toggleSidebar } = useTheme()

	useEffect(() => {
		if (!sidebarCollapsed)
			toggleSidebar()
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	return children
}
