"use client"

import { useMemo, useCallback } from "react"
import { HandCoins, X } from "lucide-react"
import SidePanel from "@/components/common/modal/SidePanel"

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
  const handleClose = useCallback(() => setIsOpen(false), [setIsOpen])

  // Chỉ mở khi có campaignId
  const isOpenModal = useMemo(() => Boolean(isOpen && campaignId), [isOpen, campaignId])

  const actions = useMemo(
    () => [
      {
        id: "close",
        ariaLabel: "Close",
        tooltip: "Close",
        icon: <X size={21} />,
        onClick: ({ close }: { close: () => void }) => {
          close()
          return true
        },
      },
      {
        id: "insight",
        ariaLabel: "Facebook Insight",
        tooltip: "Facebook Insight",
        icon: <HandCoins size={20} />,
        render: () => <InsightPanel campaignId={campaignId} adsetId={adsetId} adId={adId} />,
        remountOnSelect: false,
      },
    ],
    [campaignId, adsetId, adId],
  )

  return (
    <SidePanel
      isOpen={isOpenModal}
      onClose={handleClose}
      initialActionId="insight"
      actions={actions}
      width="65vw"
      panelDurationMs={500}
      overlayDurationMs={300}
    />
  )
}

function InsightPanel({
  campaignId,
  adsetId,
  adId,
}: {
  campaignId?: string | null
  adsetId?: string | null
  adId?: string | null
}) {
  return (
    <div className="p-4 space-y-2">
      <h3 className="text-lg font-semibold">Facebook Insight</h3>
      <div className="text-sm text-gray-600">
        <div>
          <span className="font-medium">Campaign ID:</span> {campaignId ?? "-"}
        </div>
        <div>
          <span className="font-medium">Adset ID:</span> {adsetId ?? "-"}
        </div>
        <div>
          <span className="font-medium">Ad ID:</span> {adId ?? "-"}
        </div>
      </div>
    </div>
  )
}
