"use client"

import SidePanel from "@/components/common/modal/SidePanel"
import { HandCoins, X } from "lucide-react"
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
  const { selectedProviderAccountId, selectedAccountId, selectedProviderChannelId } =
    useAdChannels()

  // Ưu tiên lấy từ object; fallback về các id rời
  const accountId = selectedProviderChannelId ?? undefined
  const internalAccountId = selectedAccountId ?? undefined

  const handleClose = useCallback(() => setIsOpen(false), [setIsOpen])

  // chỉ mở khi có campaignId (theo yêu cầu cũ)
  const isOpenModal = useMemo(() => Boolean(isOpen && campaignId), [isOpen, campaignId])

  // nếu thiếu account info thì không hiển thị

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
          accountId && internalAccountId ? (
            <FacebookInsightContent
              accountId={accountId}
              internalAccountId={internalAccountId}
              campaignId={campaignId ?? undefined}
              adsetId={adsetId ?? undefined}
              adId={adId ?? undefined}
            />
          ) : null,
        remountOnSelect: false,
      },
    ],
    [accountId, internalAccountId, campaignId, adsetId, adId],
  )

  return (
    <SidePanel
      isOpen={isOpenModal}
      onClose={handleClose}
      initialActionId="insight"
      actions={actions}
      width="75vw"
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
