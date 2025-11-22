import { getProfile } from "@/features/auth/services/auth-service"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { setPermissions, setRoles } from "@/lib/shared/permissions-storage"
import { useEffect, useRef, useState } from "react"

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
        if (res?.id) {
          setCurrentUser(res)
          // Store permissions and roles in localStorage for frontend access
          if (res.permissions && Array.isArray(res.permissions)) {
            setPermissions(res.permissions)
          }
          if (res.roles && Array.isArray(res.roles)) {
            setRoles(res.roles)
          }
        } else {
          setCurrentUser(null)
        }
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
