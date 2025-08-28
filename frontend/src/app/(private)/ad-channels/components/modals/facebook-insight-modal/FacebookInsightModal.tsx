"use client"

import { AnimatePresence, motion, Variants } from "framer-motion"
import { HandCoins, X } from "lucide-react"
import { useCallback, useEffect, useMemo } from "react"

interface FacebookInsightModalProps {
  campaignId?: string | null
  adsetId?: string | null
  adId?: string | null
  isOpen: boolean
  setIsOpen: (open: boolean) => void
}

export default function FacebookInsightModal({
  campaignId,
  adsetId,
  adId,
  isOpen,
  setIsOpen,
}: FacebookInsightModalProps) {
  const handleClose = useCallback(() => setIsOpen(false), [setIsOpen])

  // Lock/unlock body scroll theo isOpen
  useEffect(() => {
    if (!isOpen) return
    const original = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = original
    }
  }, [isOpen])

  // ESC để đóng
  useEffect(() => {
    if (!isOpen) return
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && handleClose()
    document.addEventListener("keydown", onEsc)
    return () => document.removeEventListener("keydown", onEsc)
  }, [isOpen, handleClose])

  const overlay: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.2 } },
    exit: { opacity: 0, transition: { duration: 0.2 } },
  }

  const panel: Variants = {
    hidden: { x: "100%" },
    visible: { x: 0, transition: { type: "tween", duration: 0.35 } },
    exit: { x: "100%", transition: { type: "tween", duration: 0.3 } },
  }

  const isOpenModal = useMemo(() => isOpen && campaignId, [isOpen, campaignId])

  return (
    <AnimatePresence mode="wait" initial={false}>
      {isOpenModal && (
        <>
          {/* Overlay */}
          <motion.div
            key="overlay"
            className="fixed inset-0 z-[1000] bg-black/60"
            variants={overlay}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={handleClose}
            aria-hidden
          />

          {/* Panel */}
          <motion.aside
            key="panel"
            className="fixed top-0 right-0 z-[1001] h-full max-w-[65vw] min-w-[65vw] flex gap-0"
            role="dialog"
            aria-modal="true"
            variants={panel}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {/* Sidebar actions */}
            <div className="p-2 bg-[#1C2B33] border-r border-line flex flex-col gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="w-[42px] h-[38px] flex items-center justify-center rounded bg-[#D10000] text-white transition-colors hover:bg-[#B30000]"
              >
                <X size={21} />
              </button>
              <button
                type="button"
                className="w-[42px] h-[38px] flex items-center justify-center rounded bg-[#344854] text-white"
              >
                <HandCoins size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 bg-white h-full overflow-y-auto overflow-x-hidden custom-scrollbar">
              {campaignId}
              {adsetId}
              {adId}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
