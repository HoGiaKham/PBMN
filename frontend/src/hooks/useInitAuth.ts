import { useEffect, useRef, useState } from 'react'
import { useAuthStore } from '@/features/auth/stores/useAuthStore'
import { getProfile } from '@/features/auth/services/auth-service'

export function useInitAuth() {
  const { currentUser, setCurrentUser } = useAuthStore()
  const isFetched = useRef(false)
  const [isLoading, setIsLoading] = useState(true)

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
