import { getProfile } from '@/features/auth/services/auth-service'
import { useAuthStore } from '@/features/auth/stores/useAuthStore'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

export function useInitAuth() {
  const { currentUser, setCurrentUser } = useAuthStore()
  const [isLoading, setIsLoading] = useState(true)
  const isFetched = useRef(false)

  useEffect(() => {
    if (isFetched.current || currentUser) {
      setIsLoading(false)
      return
    }

    const fetchCurrentUser = async () => {
      try {
        const res = await getProfile()
        setCurrentUser(res?.id ? res : null)
      } catch {
        setCurrentUser(null)
      } finally {
        isFetched.current = true
        setIsLoading(false)
      }
    }

    fetchCurrentUser()
  }, [currentUser, setCurrentUser])

  return { isLoading }
}
