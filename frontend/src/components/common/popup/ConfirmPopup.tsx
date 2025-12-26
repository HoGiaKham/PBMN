"use client"

import { useEffect, useRef } from "react"
import type { ReactNode } from "react"
import { MiniPresence } from "@/components/common/animations/MiniPresence"
import Portal from "@/components/common/modal/Portal"
import clsx from "clsx"

interface ConfirmPopupProps {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
  width?: string | number
  height?: string | number
  className?: string
}

export function ConfirmPopup({
  isOpen,
  onClose,
  children,
  width = "auto",
  height = "auto",
  className,
}: ConfirmPopupProps) {
  const contentRef = useRef<HTMLDivElement>(null)

  // Handle ESC key
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen, onClose])

  // Click outside to close
  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (contentRef.current && !contentRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [isOpen, onClose])

  return (
    <Portal>
      {/* Overlay */}
      <MiniPresence isOpen={isOpen}>
        {({ state, onTransitionEnd }) => (
          <div
            className={clsx("presence-fade motion-item fixed inset-0 bg-black/40", {
              "presence-fade--enter": state === "enter",
              "presence-fade--exit": state === "exit",
            })}
            style={{ zIndex: 9998 }}
            onTransitionEnd={onTransitionEnd}
            aria-hidden
            onClick={onClose}
          />
        )}
      </MiniPresence>

      {/* Popup content */}
      <MiniPresence isOpen={isOpen} initialOpen={false}>
        {({ state, onTransitionEnd }) => (
          <div
            className="fixed left-1/2 top-[20%] -translate-x-1/2 flex items-center justify-center"
            style={{ zIndex: 9999 }}
          >
            <div
              ref={(el) => {
                contentRef.current = el
                // Force reflow khi element mount với state = "idle"
                if (el && state === "idle") {
                  void el.offsetHeight
                }
              }}
              role="dialog"
              aria-modal="true"
              className={clsx(
                "presence-scale motion-item relative bg-white rounded-lg shadow-xl",
                {
                  "presence-scale--enter": state === "enter",
                  "presence-scale--exit": state === "exit",
                },
                className,
              )}
              style={{
                width: typeof width === "number" ? `${width}px` : width,
                height: typeof height === "number" ? `${height}px` : height,
              }}
              onTransitionEnd={onTransitionEnd}
              onClick={(e) => e.stopPropagation()}
            >
              {children}
            </div>
          </div>
        )}
      </MiniPresence>
    </Portal>
  )
}

