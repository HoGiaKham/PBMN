import { useEffect, useLayoutEffect, useState, useRef, HTMLAttributes } from "react"

type PresenceState = "enter" | "exit" | "idle"

export interface UsePresenceOptions {
  initialOpen?: boolean
}

export function usePresence(isOpen: boolean, options?: UsePresenceOptions) {
  const [isMounted, setIsMounted] = useState(() => options?.initialOpen ?? isOpen)
  const [state, setState] = useState<PresenceState>(() => {
    // Nếu initialOpen = true, bắt đầu với "enter", ngược lại "idle"
    return options?.initialOpen ?? isOpen ? "enter" : "idle"
  })
  const isOpenRef = useRef(isOpen)
  const animationTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    // Clear timeout nếu có
    if (animationTimeoutRef.current) {
      clearTimeout(animationTimeoutRef.current)
      animationTimeoutRef.current = null
    }

    // Khi mở
    if (isOpen && !isMounted) {
      setIsMounted(true)
      // Đảm bảo state là "idle" trước để browser render initial style
      setState("idle")
      // Dùng setTimeout với delay để đảm bảo browser đã render initial state
      // trước khi trigger animation. Delay 20ms đủ để browser render.
      animationTimeoutRef.current = setTimeout(() => {
        if (isOpenRef.current) {
          setState("enter")
        }
      }, 20)
    } else if (isOpen && isMounted && state !== "enter") {
      // Nếu đã mounted, đảm bảo state là "enter"
      setState("enter")
    }

    // Khi đóng
    if (!isOpen && isMounted && state !== "exit") {
      setState("exit")
    }

    isOpenRef.current = isOpen

    return () => {
      if (animationTimeoutRef.current) {
        clearTimeout(animationTimeoutRef.current)
        animationTimeoutRef.current = null
      }
    }
  }, [isOpen, isMounted, state])

  const handleTransitionEnd: HTMLAttributes<HTMLElement>["onTransitionEnd"] = (e) => {
    // Chỉ quan tâm opacity hoặc transform (cả 2 đều có thể trigger)
    // Nhưng chỉ xử lý một lần khi đang exit
    if (e.propertyName !== "opacity" && e.propertyName !== "transform") return
    // Chỉ unmount khi đang ở exit state và isOpen = false
    if (!isOpenRef.current && state === "exit") {
      setIsMounted(false)
      setState("idle")
    }
  }

  return { isMounted, state, handleTransitionEnd }
}

