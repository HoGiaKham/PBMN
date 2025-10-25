"use client"

import clsx from "clsx"
import { AnimatePresence, motion } from "framer-motion"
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
      <AnimatePresence mode="popLayout" initial={false}>
        {selectedCampaignId && (
          <motion.div
            key={selectedCampaignId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded font-medium border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50",
            )}
          >
            <span className="font-medium text-slate-700">Chiến dịch:</span>
            <span className="truncate max-w-[220px]">{selectedCampaignId}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Label hiển thị Adset được chọn */}
      <AnimatePresence mode="popLayout" initial={false}>
        {selectedAdsetId && (
          <motion.div
            key={selectedAdsetId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded font-medium border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50",
            )}
          >
            <span className="font-medium text-slate-700">Nhóm quảng cáo:</span>
            <span className="truncate max-w-[220px]">{selectedAdsetId}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
