'use client'

import AdAccountDropdown from './components/dropdowns/AdAccountDropdown'
import FacebookAdChannelTab from './components/FacebookAdChannelTab'
import { useAdChannels } from './provider.ad-channels'

export default function Page() {
  const { accounts, isLoading, selectedAccountId, selectedChannelId, setChannel } = useAdChannels()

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
      <div className="py-2 px-6 border-b border-line flex justify-between">
        <AdAccountDropdown
          accounts={accounts}
          selectedAccountId={selectedAccountId}
          selectedChannelId={selectedChannelId}
          onSelectChannel={setChannel}
        />
      </div>

      <FacebookAdChannelTab />
    </div>
  )
}
