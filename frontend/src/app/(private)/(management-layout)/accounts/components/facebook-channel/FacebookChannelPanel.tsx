"use client"

import type { Account } from "@/features/account/types"
import FacebookChannelList from "./FacebookChannelList"

interface PagesPanelProps {
  account?: Account
}

export default function PagesPanel({ account }: PagesPanelProps) {
  if (!account) {
    return (
      <div className="p-6 text-center text-slate-500">
        Chọn một tài khoản để xem danh sách pages
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="text-base font-bold text-slate-900 px-4 py-3 border-b border-line bg-slate-100">
        Danh sách trang
      </div>
      <div className="p-4">
        <FacebookChannelList account={account} />
      </div>
    </div>
  )
}
