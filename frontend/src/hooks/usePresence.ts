"use client"

import { useEffect, useRef, useState } from "react"
import type { HTMLAttributes } from "react"

type PresenceState = "enter" | "exit" | "idle"

export interface UsePresenceOptions {
  initialOpen?: boolean
  transitionMs?: number
}

export function usePresence(isOpen: boolean, options?: UsePresenceOptions) {
  const transitionMs = options?.transitionMs ?? 150 // thời gian transition bạn dùng trong CSS

  const [isMounted, setIsMounted] = useState(() => options?.initialOpen ?? isOpen)
  const [state, setState] = useState<PresenceState>(() =>
    (options?.initialOpen ?? isOpen) ? "enter" : "idle",
  )

  const isOpenRef = useRef(isOpen)
  const raf1 = useRef<number | null>(null)
  const raf2 = useRef<number | null>(null)
  const fallbackTimeout = useRef<NodeJS.Timeout | null>(null)

  // 🚀 CLEANUP chung
  const cleanup = () => {
    if (raf1.current) cancelAnimationFrame(raf1.current)
    if (raf2.current) cancelAnimationFrame(raf2.current)
    if (fallbackTimeout.current) clearTimeout(fallbackTimeout.current)
  }

  // -----------------------------------------------------
  // 🚀 HANDLE ENTER
  // -----------------------------------------------------
  useEffect(() => {
    cleanup()

    // Nếu mở overlay
    if (isOpen) {
      if (!isMounted) {
        // mount
        setIsMounted(true)
        setState("idle")

        // Double RAF đảm bảo DOM render xong trước khi enter
        raf1.current = requestAnimationFrame(() => {
          raf2.current = requestAnimationFrame(() => {
            if (isOpenRef.current) setState("enter")
          })
        })
      } else {
        setState("enter")
      }
    }

    // -----------------------------------------------------
    // 🚀 HANDLE EXIT
    // -----------------------------------------------------
    if (!isOpen && isMounted) {
      setState("exit")

      // fallback to avoid stuck overlay
      fallbackTimeout.current = setTimeout(() => {
        if (!isOpenRef.current) {
          setIsMounted(false)
          setState("idle")
        }
      }, transitionMs + 50)
    }

    isOpenRef.current = isOpen

    return cleanup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isMounted])

  // -----------------------------------------------------
  // 🚀 TransitionEnd handler — optional, improves smoothness
  // -----------------------------------------------------
  const handleTransitionEnd: HTMLAttributes<HTMLElement>["onTransitionEnd"] = () => {
    if (!isOpenRef.current && state === "exit") {
      cleanup()
      setIsMounted(false)
      setState("idle")
    }
  }

  return { isMounted, state, handleTransitionEnd }
}
