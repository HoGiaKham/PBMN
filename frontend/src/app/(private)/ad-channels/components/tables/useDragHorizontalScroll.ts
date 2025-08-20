// useDragHorizontalScroll.ts
import { useCallback, useRef, useState } from 'react'

export function useDragHorizontalScroll<T extends HTMLElement | null>(
  containerRef: React.RefObject<T>,
) {
  const [dragging, setDragging] = useState(false)
  const startXRef = useRef(0)
  const startLeftRef = useRef(0)

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0) return
      const target = e.target as HTMLElement
      if (target.closest('[data-no-drag]')) return

      const el = containerRef.current as unknown as HTMLElement | null
      if (!el) return

      setDragging(true)
      startXRef.current = e.clientX
      startLeftRef.current = el.scrollLeft
      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
      e.preventDefault()
    },
    [containerRef],
  )

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return

      const el = containerRef.current as unknown as HTMLElement | null
      if (!el) return

      const dx = e.clientX - startXRef.current
      el.scrollLeft = startLeftRef.current - dx
      e.preventDefault()
    },
    [dragging, containerRef],
  )

  const stop = useCallback(() => setDragging(false), [])

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: stop,
    onPointerCancel: stop,
    className: dragging ? 'cursor-grabbing select-none' : 'cursor-grab select-none',
  } as const
}
