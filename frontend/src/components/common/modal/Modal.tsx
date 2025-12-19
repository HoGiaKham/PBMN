"use client"

import { useOverlayStack } from "@/hooks/useOverlayStack"
import { MiniPresence } from "@/components/common/animations/MiniPresence"
import { LuX as X } from "react-icons/lu"
import { useEffect, useId, useRef } from "react"
import type { ReactNode } from "react"
import Portal from "./Portal"
import clsx from "clsx"

interface ModalProps {
  title: string
  isOpen: boolean
  onClose: () => void
  children: ReactNode
}

const BASE_Z = 1000
const STEP = 10

export default function Modal({ title, isOpen, onClose, children }: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const id = useId()
  const { topId, register, unregister, stack } = useOverlayStack()

  // đăng ký modal vào stack
  useEffect(() => {
    if (isOpen) register(id)
    return () => unregister(id)
  }, [isOpen, id, register, unregister])

  // chỉ modal top-most mới handle ESC
  useEffect(() => {
    if (!isOpen || topId !== id) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen, onClose, topId, id])

  // lock body scroll khi modal mở
  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [isOpen])

  // Tính zIndex dựa theo vị trí trong stack
  const index = stack.indexOf(id)
  const overlayZ = BASE_Z + index * STEP
  const contentZ = overlayZ + 1

  return (
    <Portal>
      {/* Overlay - tách riêng để luôn có fade-in */}
      <MiniPresence isOpen={isOpen}>
        {({ state, onTransitionEnd }) => (
          <div
            className={clsx("presence-fade motion-item fixed inset-0 bg-black/60", {
              "presence-fade--enter": state === "enter",
              "presence-fade--exit": state === "exit",
            })}
            style={{ zIndex: overlayZ }}
            onTransitionEnd={onTransitionEnd}
            aria-hidden
            onClick={onClose}
          />
        )}
      </MiniPresence>

      {/* Modal content */}
      <MiniPresence isOpen={isOpen} initialOpen={false}>
        {({ state, onTransitionEnd }) => (
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
            style={{ zIndex: contentZ }}
          >
            <div
              ref={(el) => {
                contentRef.current = el
                // Force reflow khi element mount với state = "idle" để đảm bảo browser render initial state
                if (el && state === "idle") {
                  // Trigger reflow bằng cách đọc offsetHeight
                  void el.offsetHeight
                }
              }}
              role="dialog"
              aria-modal="true"
              className={clsx(
                "presence-scale motion-item relative bg-white rounded-md max-w-[90vw] w-full shadow-xl",
                {
                  "presence-scale--enter": state === "enter",
                  "presence-scale--exit": state === "exit",
                },
              )}
              onTransitionEnd={onTransitionEnd}
            >
              {/* Header */}
              <div className="flex items-center justify-between w-full border-b border-line pl-4 pr-3 py-3.5">
                <h3 className="text-[0.95rem] tracking-tight font-bold leading-none">{title}</h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-slate-500 hover:text-red-800 transition-colors p-0 leading-none"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              {children}
            </div>
          </div>
        )}
      </MiniPresence>
    </Portal>
  )
}
