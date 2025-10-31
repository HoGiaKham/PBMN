"use client"

import { Account } from "@/features/account/types"
import { formatDate } from "@/lib/server"
import FacebookAdChannelList from "./FacebookAdChannelList"

interface AdAccountsPanelProps {
  account?: Account
}

export default function AdAccountsPanel({ account }: AdAccountsPanelProps) {
  if (!account) {
    return <div className="p-6 text-center text-slate-500">Chọn một tài khoản để xem thông tin</div>
  }

  return (
    <div className="w-full">
      <div className="text-base font-bold text-slate-900 px-4 py-3 border-b border-line bg-slate-100">
        Thông tin tài khoản
      </div>
      <div className="w-full">
        {/* Account Info Section */}
        <div className="p-4 border-b border-line grid grid-cols-2 gap-4">
          <div className="flex items-center leading-none">
            <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">Loại tài khoản</p>
            <p className="font-semibold text-slate-700 text-[0.85rem] capitalize">
              {account.provider}
            </p>
          </div>

          <div className="flex items-center leading-none">
            <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">ID Tài khoản</p>
            <p className="font-semibold text-slate-700 text-[0.85rem]">
              {account.providerAccountId}
            </p>
          </div>

          <div className="flex items-center leading-none">
            <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">Email</p>
            <p className="font-semibold text-slate-700 text-[0.85rem]">
              {account.providerAccountEmail}
            </p>
          </div>

          <div className="flex items-center leading-none">
            <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">Tên tài khoản</p>
            <p className="font-semibold text-slate-700 text-[0.85rem]">
              {account.providerAccountName}
            </p>
          </div>

          <div className="flex items-center leading-none">
            <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">
              Cập nhật lần cuối
            </p>
            <p className="font-semibold text-slate-700 text-[0.85rem]">
              {formatDate(account.updatedAt || "")}
            </p>
          </div>

          <div className="flex items-center leading-none">
            <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">Ngày hết hạn</p>
            <p className="font-semibold text-slate-700 text-[0.85rem]">
              {formatDate(account.accountUsers?.[0]?.expiresAt || "")}
            </p>
          </div>
        </div>

        {/* Ad Channels List */}
        <div className="p-4">
          <FacebookAdChannelList account={account} />
        </div>
      </div>
    </div>
  )
}
