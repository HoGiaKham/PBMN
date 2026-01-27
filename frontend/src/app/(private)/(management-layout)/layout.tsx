"use client"

import MessageToast from "@/components/common/MessageToast"
import clsx from "clsx"

export default function ManagementLayout({ children }: { children: React.ReactNode }) {

  return (
    <div
      className={clsx(
        "min-h-screen transition-all duration-300 ease-in-out bg-white",
      )}
    >
      <div className="w-full">
        <MessageToast />
        {children}
      </div>
    </div>
  )
}
