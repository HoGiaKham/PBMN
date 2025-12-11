"use client"

import clsx from "clsx"
import { MiniPresence } from "@/components/common/animations/MiniPresence"
import { LuCircleFadingPlus as CircleFadingPlus } from "react-icons/lu"
import { useAdChannels } from "../provider.ad-channels"
import IconButton from "@/components/common/button/IconButton"

interface FacebookBreadcrumbProps {
  handleOpenFacebookCreateModal: () => void
}

export default function FacebookBreadcrumb({
  handleOpenFacebookCreateModal,
}: FacebookBreadcrumbProps) {
  const { selectedCampaignId, selectedAdsetId } = useAdChannels()

  return (
    <div className="flex items-center gap-2">
      {/* Button tạo nhanh quảng cáo */}
      <div className="flex items-center gap-2">
        <IconButton type="button" tabIndex={-1} onClick={handleOpenFacebookCreateModal}>
          <CircleFadingPlus size={18} />
          Tạo quảng cáo
        </IconButton>
      </div>

      {/* Label hiển thị Campaign được chọn */}
      <MiniPresence isOpen={!!selectedCampaignId}>
        {({ state, onTransitionEnd }) => (
          <div
            key={selectedCampaignId}
            className={clsx(
              "presence-slide motion-item inline-flex items-center gap-1.5 rounded font-medium border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50",
              {
                "presence-slide--enter": state === "enter",
                "presence-slide--exit": state === "exit",
              },
            )}
            onTransitionEnd={onTransitionEnd}
          >
            <span className="font-medium text-slate-700">Chiến dịch:</span>
            <span className="truncate max-w-[220px]">{selectedCampaignId}</span>
          </div>
        )}
      </MiniPresence>

      {/* Label hiển thị Adset được chọn */}
      <MiniPresence isOpen={!!selectedAdsetId}>
        {({ state, onTransitionEnd }) => (
          <div
            key={selectedAdsetId}
            className={clsx(
              "presence-slide motion-item inline-flex items-center gap-1.5 rounded font-medium border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50",
              {
                "presence-slide--enter": state === "enter",
                "presence-slide--exit": state === "exit",
              },
            )}
            onTransitionEnd={onTransitionEnd}
          >
            <span className="font-medium text-slate-700">Nhóm quảng cáo:</span>
            <span className="truncate max-w-[220px]">{selectedAdsetId}</span>
          </div>
        )}
      </MiniPresence>
    </div>
  )
}
