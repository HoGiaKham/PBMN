"use client"

import { LuRefreshCw as RefreshCw } from "react-icons/lu"
import AdAccountDropdown from "../../../components/common/AdAccountDropdown"
import FacebookAdChannelTab from "./components/FacebookAdChannelTab"
import { useAdChannels } from "./provider.ad-channels"

export default function Page() {
  const { accounts, isLoading, selectedAccountId, selectedChannelId, setChannel, triggerRefresh } =
    useAdChannels()

  if (isLoading) return <div className="p-10 text-medium text-center">Đang tải…</div>
  if (
    !accounts?.length ||
    accounts?.length <= 0 ||
    !accounts?.find((acc) => acc.accountAdChannels?.length > 0)
  )
    return <div className="p-10 text-medium text-center">Không có tài khoản nào</div>
  if (!selectedAccountId)
    return <div className="p-10 text-medium text-center">Đang chọn mặc định…</div>
  if (!selectedChannelId)
    return <div className="p-10 text-medium text-center">Đang chọn mặc định…</div>

  return (
    <div className="w-full">
      <div className="py-2 px-content border-b border-line flex justify-between items-center">
        <AdAccountDropdown
          accounts={accounts}
          selectedAccountId={selectedAccountId}
          selectedChannelId={selectedChannelId}
          onSelectChannel={setChannel}
        />
        <div className="flex items-center justify-end">
          <button
            type="button"
            tabIndex={-1}
            onClick={triggerRefresh}
            className="outline-none rounded-df border border-line w-[40px] h-[40px] flex items-center justify-center shadow"
          >
            <RefreshCw size={20} className="text-slate-500" />
          </button>
        </div>
      </div>

      <FacebookAdChannelTab />
    </div>
  )
}
