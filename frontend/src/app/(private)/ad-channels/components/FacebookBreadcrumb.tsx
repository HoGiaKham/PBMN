'use client'

import { TableConfigSource } from '@/features/table-config/types'
import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { CirclePlus, LayoutGrid, RefreshCw } from 'lucide-react'
import { useAdChannels } from '../provider.ad-channels'
import { useCampaignsInfiniteQuery } from '@/hooks/queries/useCampaignsQuery'

interface FacebookBreadcrumbProps {
  handleOpenFacebookCreateModal: () => void
}

const SELECTED_TAB_LABELS: Record<string, string> = {
  'campaigns': 'Chiến dịch',
  'adsets': 'Nhóm quảng cáo',
  'ads': 'Quảng cáo',
}

export default function FacebookBreadcrumb({
  handleOpenFacebookCreateModal,
}: FacebookBreadcrumbProps) {
  const { selectedTab, selectedCampaignId, selectedAdsetId } = useAdChannels()

  return (
    <div className="flex items-center gap-2">

      {/* Button tạo nhanh quảng cáo */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          tabIndex={-1}
          onClick={handleOpenFacebookCreateModal}
          className={clsx(
            '!outline-none inline-flex items-center max-h-[38px] h-[38px] justify-start py-2 gap-2 rounded border border-primary bg-primary-bg text-primary pl-2 pr-5 text-[0.9rem] font-bold',
          )}
        >
          <CirclePlus size={20} />
          <span className="flex-1 leading-none select-none relative -top-px">
            Tạo nhanh quảng cáo
          </span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          onClick={handleOpenFacebookCreateModal}
          className={clsx(
            '!outline-none inline-flex items-center max-h-[38px] h-[38px] justify-start py-2 gap-2 rounded border border-line bg-white pl-2 pr-5 text-[0.9rem] font-bold',
          )}
        >
          <RefreshCw size={16} />
          <span className="flex-1 leading-none select-none relative -top-px">
            Tải lại
          </span>
        </button>
      </div>

      {/* Label hiển thị Campaign được chọn */}
      <AnimatePresence mode="popLayout" initial={false}>
        {selectedCampaignId && (
          <motion.div
            key={selectedCampaignId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={clsx(
              'inline-flex items-center gap-1.5 rounded font-medium border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50',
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
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={clsx(
              'inline-flex items-center gap-1.5 rounded font-medium border border-line bg-white px-3 py-2 text-sm hover:bg-gray-50',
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
