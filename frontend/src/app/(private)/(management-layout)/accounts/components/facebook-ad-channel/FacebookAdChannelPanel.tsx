"use client"

import type { Account } from "@/features/account/types"
import FacebookAdChannelList from "./FacebookAdChannelList"

interface AdAccountsPanelProps {
  account?: Account
}

export default function AdAccountsPanel({ account }: AdAccountsPanelProps) {
  if (!account) {
    return (
      <div className="p-6 text-center text-slate-500">
        Chọn một tài khoản để xem danh sách tài khoản quảng cáo
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="text-base font-bold text-slate-900 px-4 py-3 border-b border-line bg-slate-100">
        Danh sách tài khoản quảng cáo
      </div>
      <div className="p-4">
        <FacebookAdChannelList account={account} />
      </div>
    </div>
  )
}
