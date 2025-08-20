'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { ReactNode, useEffect, useRef } from 'react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
}

export default function Modal({ isOpen, onClose, children }: ModalProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const escapePressedRef = useRef(false)
  const mouseDownInsideRef = useRef(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && contentRef.current?.contains(document.activeElement)) {
        escapePressedRef.current = true
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && escapePressedRef.current) {
        escapePressedRef.current = false
        onClose()
      }
    }

    const handleMouseDown = (e: MouseEvent) => {
      if (contentRef.current?.contains(e.target as Node)) {
        mouseDownInsideRef.current = true
      } else {
        mouseDownInsideRef.current = false
      }
    }

    const handleMouseUp = () => {
      // Nếu chuột không bắt đầu từ content và thả ra trên overlay => cho phép đóng
      if (!mouseDownInsideRef.current && isOpen) {
        onClose()
      }
    }

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      window.addEventListener('keyup', handleKeyUp)
      window.addEventListener('mousedown', handleMouseDown)
      window.addEventListener('mouseup', handleMouseUp)
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/30 z-[1000] flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            ref={contentRef}
            className="bg-white rounded-md relative min-w-[320px] max-w-[90vw] max-h-[90vh] shadow-xl"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
          >
            <button
              type="button"
              tabIndex={-1}
              onClick={onClose}
              className="absolute z-10 right-2 top-2 text-gray-500 hover:text-red-800 transition-colors"
              aria-label="Close modal"
            >
              <X size={23} />
            </button>

            {/* Nội dung modal */}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
