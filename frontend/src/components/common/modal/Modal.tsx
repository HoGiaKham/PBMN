"use client"

import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"
import { ReactNode, useEffect, useRef } from "react"
import Portal from "./Portal"

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
}

export default function Modal({ isOpen, onClose, children }: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const mouseDownInsideRef = useRef(false)

  // Lock/unlock body scroll khi mở modal
  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [isOpen])

  // ESC để đóng (không phụ thuộc focus để tránh kẹt)
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [isOpen, onClose])

  // Click-outside: chỉ đóng khi mousedown bắt đầu ngoài content và mouseup trên overlay
  useEffect(() => {
    if (!isOpen) return

    const handleMouseDown = (e: MouseEvent) => {
      mouseDownInsideRef.current = !!contentRef.current?.contains(e.target as Node)
    }
    const handleMouseUp = (e: MouseEvent) => {
      const upInside = !!contentRef.current?.contains(e.target as Node)
      if (!mouseDownInsideRef.current && !upInside) onClose()
    }

    window.addEventListener("mousedown", handleMouseDown)
    window.addEventListener("mouseup", handleMouseUp)
    return () => {
      window.removeEventListener("mousedown", handleMouseDown)
      window.removeEventListener("mouseup", handleMouseUp)
    }
  }, [isOpen, onClose])

  return (
    <Portal>
      <AnimatePresence initial={false} mode="wait">
        {isOpen && (
          <>
            {/* Overlay full-screen, fixed đúng viewport */}
            <motion.div
              className="fixed inset-0 z-[1001] bg-black/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              aria-hidden
            />

            {/* Wrapper center bằng flex, tách khỏi overlay để tránh nhận click */}
            <motion.div
              className="fixed inset-0 z-[1001] flex items-center justify-center"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 1 }}
            >
              {/* Content */}
              <motion.div
                ref={contentRef}
                role="dialog"
                aria-modal="true"
                className="relative bg-white rounded-md min-w-[320px] max-w-[90vw] max-h-[90vh] shadow-xl"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
              >
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute right-2 top-2 z-10 text-gray-500 hover:text-red-800 transition-colors"
                  aria-label="Close modal"
                >
                  <X size={23} />
                </button>

                {children}
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </Portal>
  )
}
