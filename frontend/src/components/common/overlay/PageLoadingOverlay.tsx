"use client"

import { AnimatePresence, motion } from "framer-motion"
import { createPortal } from "react-dom"
import { LuLoader as Loader2 } from "react-icons/lu"
import React, { useEffect, useState } from "react"

export default function PageLoadingOverlay({ show }: { show: boolean }) {
  const [container, setContainer] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setContainer(document.body)
  }, [])

  if (!container) return null
  // tránh chạy exit ngay lần mount đầu
  return createPortal(
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          key="page-loader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[9999] bg-white/70 backdrop-blur-sm flex items-center justify-center"
        >
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
