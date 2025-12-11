"use client"

import { MiniPresence } from "@/components/common/animations/MiniPresence"
import React from "react"
import clsx from "clsx"

interface LoadingOverlayProps {
  show: boolean
  text?: string
  className?: string
}

export default function TableLoadingOverlay({
  show,
  text = "Đang tải dữ liệu...",
  className = "",
}: LoadingOverlayProps) {
  return (
    <MiniPresence isOpen={show}>
      {({ state, onTransitionEnd }) => (
        <div
          className={clsx(
            "presence-fade motion-item py-20 absolute left-[-2px] right-[-2px] bottom-[-2px] top-[-2px] bg-white/80 z-[100] flex items-center justify-center",
            className,
            {
              "presence-fade--enter": state === "enter",
              "presence-fade--exit": state === "exit",
            },
          )}
          onTransitionEnd={onTransitionEnd}
        >
          <div className="flex items-center gap-2 text-gray-500 text-md font-medium">
            <span className="animate-spin w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full"></span>
            {text}
          </div>
        </div>
      )}
    </MiniPresence>
  )
}
