"use client"

import { useOverlayStack } from "@/hooks/useOverlayStack"
import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"
import { ReactNode, useEffect, useId, useRef } from "react"
import Portal from "./Portal"

interface ModalProps {
  title: string
  isOpen: boolean
  onClose: () => void
  children: ReactNode
}

export default function Modal({ title, isOpen, onClose, children }: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const mouseDownInsideRef = useRef(false)
  const id = useId()
  const { topId, register, unregister } = useOverlayStack()

  // đăng ký/unregister modal vào stack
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

  // lock body scroll
  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [isOpen])

  // click outside logic (giữ nguyên code bạn có)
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
            <motion.div
              className="fixed inset-0 z-[1001] bg-black/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              aria-hidden
            />
            <motion.div
              className="fixed inset-0 z-[1001] flex items-center justify-center"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 1 }}
            >
              <motion.div
                ref={contentRef}
                role="dialog"
                aria-modal="true"
                className="relative bg-white rounded-md min-w-[320px] max-w-[90vw] shadow-xl"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
              >
                <div className="flex items-center justify-between w-full border-b border-line pl-4 pr-3 py-2.5">
                  <h3 className="font-semibold text-[0.925rem]">{title}</h3>
                  <button
                    type="button"
                    onClick={onClose}
                    className=" text-slate-500 hover:text-red-800 transition-colors p-0 leading-none"
                    aria-label="Close modal"
                  >
                    <X size={22} />
                  </button>
                </div>
                <div className="max-h-[90vh] overflow-auto custom-scrollbar">{children}</div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </Portal>
  )
}
