"use client"

import { MiniPresence } from "@/components/common/animations/MiniPresence"
import { createPortal } from "react-dom"
import { LuLoader as Loader2 } from "react-icons/lu"
import React, { useEffect, useState } from "react"
import clsx from "clsx"

export default function PageLoadingOverlay({ show }: { show: boolean }) {
  const [container, setContainer] = useState<HTMLElement | null>(null)

  useEffect(() => {
    setContainer(document.body)
  }, [])

  if (!container) return null

  return createPortal(
    <MiniPresence isOpen={show}>
      {({ state, onTransitionEnd }) => (
        <div
          className={clsx(
            "presence-fade motion-item fixed inset-0 z-[9999] bg-white backdrop-blur-sm flex items-center justify-center",
            {
              "presence-fade--enter": state === "enter",
              "presence-fade--exit": state === "exit",
            },
          )}
          onTransitionEnd={onTransitionEnd}
        >
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      )}
    </MiniPresence>,
    document.body,
  )
}
