"use client"

import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { useCallback, useMemo } from "react"

export function useUrlState(
  key: string,
  defaultValue: string | null = null,
  options?: { resetOthers?: boolean },
) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const value = useMemo(() => {
    return searchParams.get(key) ?? defaultValue
  }, [searchParams, key, defaultValue])

  const setValue = useCallback(
    (newValue: string | null) => {
      const params = new URLSearchParams(options?.resetOthers ? "" : searchParams.toString())
      if (!newValue) {
        params.delete(key)
      } else {
        params.set(key, newValue)
      }
      router.replace(`${pathname}?${params.toString()}`)
    },
    [searchParams, key, router, pathname, options?.resetOthers],
  )

  return [value, setValue] as const
}
