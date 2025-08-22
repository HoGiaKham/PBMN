'use client'

import { TableConfigSource } from '@/features/table-config/types'
import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { CirclePlus, LayoutGrid } from 'lucide-react'
import { useAdChannels } from '../provider.ad-channels'

interface FacebookBreadcrumbProps {
  handleOpenFacebookCreateModal: () => void
}

export default function FacebookBreadcrumb({
  handleOpenFacebookCreateModal,
}: FacebookBreadcrumbProps) {
  const { selectedTab, selectedCampaignId, selectedAdsetId } = useAdChannels()

  return (
    <div className="flex items-center gap-2">
      {/* Tab */}
      <AnimatePresence mode="popLayout" initial={false}>
        {selectedTab && (
          <motion.div
            key={selectedTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={clsx(
              'hidden items-center justify-start gap-3 rounded min-w-[230px] border border-primary bg-primary-bg text-primary px-3 text-sm font-bold',
            )}
          >
            <div className="pr-3 border-r border-primary py-2">
              <LayoutGrid size={18} />
            </div>
            <span className="flex-1 leading-none select-none">
              {selectedTab === TableConfigSource.CAMPAIGNS && 'Quản lý chiến dịch'}
              {selectedTab === TableConfigSource.ADSETS && 'Quản lý nhóm quảng cáo'}
              {selectedTab === TableConfigSource.ADS && 'Quản lý quảng cáo'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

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
          <span className="flex-1 leading-none select-none relative -top-px">Tạo nhanh quảng cáo</span>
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
