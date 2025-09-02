"use client"

import PageLoadingOverlay from "@/components/common/overlay/PageLoadingOverlay"
import RouteLoading from "@/components/common/overlay/RouteLoading"
import { SocketProvider } from "@/context/SocketContext"
import { ThemeProvider } from "@/context/ThemeContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { useInitAuth } from "@/hooks/useInitAuth"

export default function Providers({ children }: { children: React.ReactNode }) {
  const { isLoading: isAuthLoading } = useInitAuth()
  const { currentUser } = useAuthStore()

  const showLoading = isAuthLoading || !currentUser

  return (
    <ThemeProvider>
      <SocketProvider user={currentUser || null}>
        <RouteLoading />
        <PageLoadingOverlay show={showLoading} />
        {children}
      </SocketProvider>
    </ThemeProvider>
  )
}
