"use client"

import { useEffect, useMemo } from "react"
import { createPortal } from "react-dom"

export default function Portal({
  children,
  container,
}: {
  children: React.ReactNode
  container?: Element | null
}) {
  const el = useMemo(() => document.createElement("div"), [])
  useEffect(() => {
    const target = container ?? document.body
    // Kiểm tra xem element đã được append chưa để tránh lỗi
    if (!target.contains(el)) {
      target.appendChild(el)
    }
    return () => {
      // Kiểm tra xem element vẫn còn trong DOM trước khi remove
      if (target.contains(el)) {
        target.removeChild(el)
      }
    }
  }, [el, container])

  return createPortal(children, el)
}
