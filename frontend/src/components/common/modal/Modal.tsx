"use client"

import { useOverlayStack } from "@/hooks/useOverlayStack"
import { AnimatePresence, motion } from "framer-motion"
import { LuX as X } from "react-icons/lu"
import { ReactNode, useEffect, useId, useRef } from "react"
import Portal from "./Portal"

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
    const onKey = (e: KeyboardEvent) => {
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
      <AnimatePresence initial={false} mode="wait">
        {isOpen && (
          <>
            {/* Overlay */}
            <motion.div
              className="fixed inset-0 bg-black/60"
              style={{ zIndex: overlayZ }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              aria-hidden
              onClick={onClose} // click overlay để close
            />

            {/* Modal content */}
            <motion.div
              className="fixed left-1/2 top-1/2 -translate-1/2 flex items-center justify-center"
              style={{ zIndex: contentZ }}
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 1 }}
            >
              <motion.div
                ref={contentRef}
                role="dialog"
                aria-modal="true"
                className="relative bg-white rounded-md max-w-[90vw] w-full shadow-xl"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
              >
                {/* Header */}
                <div className="flex items-center justify-between w-full border-b border-line pl-4 pr-3 py-3.5">
                  <h3 className="text-md font-bold leading-none">{title}</h3>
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
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </Portal>
  )
}
