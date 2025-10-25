"use client"

import SidePanel from "@/components/common/modal/SidePanel"
import { LuHandCoins as HandCoins, LuX as X } from "react-icons/lu"
import { useCallback, useMemo } from "react"
import { useAdChannels } from "../../../provider.ad-channels"
import FacebookInsightContent from "./FacebookInsightPanel"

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
  const { selectedChannelId, selectedAccountId, selectedProviderChannelId } = useAdChannels()

  const accountId = selectedProviderChannelId ?? undefined
  const internalAccountId = selectedAccountId ?? undefined
  const internalChannelId = selectedChannelId ?? undefined

  const handleClose = useCallback(() => setIsOpen(false), [setIsOpen])

  const isOpenModal = useMemo(() => Boolean(isOpen && campaignId), [isOpen, campaignId])

  const actions = useMemo(
    () => [
      {
        id: "close",
        ariaLabel: "Close",
        tooltip: "Close",
        icon: <X size={18} />,
        onClick: ({ close }: { close: () => void }) => {
          close()
          return true
        },
      },
      {
        id: "insight",
        ariaLabel: "Facebook Insight",
        tooltip: "Facebook Insight",
        icon: <HandCoins size={18} />,
        render: () =>
          accountId && internalAccountId && internalChannelId ? (
            <FacebookInsightContent
              accountId={accountId}
              internalChannelId={internalChannelId}
              internalAccountId={internalAccountId}
              campaignId={campaignId ?? undefined}
              adsetId={adsetId ?? undefined}
              adId={adId ?? undefined}
            />
          ) : null,
        remountOnSelect: false,
      },
    ],
    [accountId, internalAccountId, internalChannelId, campaignId, adsetId, adId],
  )

  return (
    <SidePanel
      isOpen={isOpenModal}
      onClose={handleClose}
      initialActionId="insight"
      actions={actions}
      width="2xl:w-[75vw] md:w-[100vw]"
      panelDurationMs={500}
      overlayDurationMs={300}
    />
  )
}

// Lượt mua
// Giá 1 lượt mua
// Lượt bắt đầu thanh toán
// Giá 1 Lượt bắt đầu thanh toán
// Lượt bắt đầu trò chuyện qua tin nhắn
// Giá 1 Lượt bắt đầu trò chuyện qua tin nhắn
// Thời gian xem trung bình
// CTR (nhấp vào liên kết)
// CPC (nhấp vào liên kết)
