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
    target.appendChild(el)
    return () => {
      target.removeChild(el)
    }
  }, [el, container])

  return createPortal(children, el)
}
