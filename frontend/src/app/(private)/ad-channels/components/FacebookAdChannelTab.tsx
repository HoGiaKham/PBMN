"use client"

import type { FacebookAd, FacebookAdset, FacebookCampaign } from "@/features/facebook/types"
import { TableConfigSourceEnum, type TableConfig } from "@/features/table-config/types"
import clsx from "clsx"
import {
  LuFolderKanban as FolderKanban,
  LuLayoutDashboard as LayoutDashboard,
  LuSquareKanban as SquareKanban,
} from "react-icons/lu"
import { type ReactNode, useCallback, useMemo, useState } from "react"
import { ActiveTableConfigProvider, useActiveTableConfig } from "../provider.active-config"
import { useAdChannels } from "../provider.ad-channels" // <-- import provider bạn vừa sửa
import TableConfigDropdown from "./dropdowns/TableConfigDropdown"
import FacebookBreadcrumb from "./FacebookBreadcrumb"
import FacebookInsightModal from "./modals/facebook-insight-modal/FacebookInsightModal"
import FacebookQuickCreateModal from "./modals/facebook-quick-create-modal/FacebookQuickCreateModal"
import TableConfigModal from "./modals/table-config-modal/TableConfigModal"
import FacebookAdsetsTab from "./tabs/FacebookAdsetsTab"
import FacebookAdsTab from "./tabs/FacebookAdsTab"
import FacebookCampaignTab from "./tabs/FacebookCampaignsTab"
import Modal from "@/components/common/modal/Modal"

const TABS: { key: TableConfigSourceEnum; label: string; icon: ReactNode }[] = [
  {
    key: TableConfigSourceEnum.CAMPAIGNS,
    label: "Chiến dịch",
    icon: <FolderKanban size={18} />,
  },
  {
    key: TableConfigSourceEnum.ADSETS,
    label: "Nhóm quảng cáo",
    icon: <LayoutDashboard size={18} />,
  },
  {
    key: TableConfigSourceEnum.ADS,
    label: "Quảng cáo",
    icon: <SquareKanban size={18} />,
  },
]

export default function FacebookAdChannelTab() {
  const { selectedTab, goToTabWithQueryChanges } = useAdChannels()
  const tabs = useMemo(() => TABS, [])
  const [openView, setOpenView] = useState<boolean>(false)
  const [campaginId, setCampaignId] = useState<string | null>(null)
  const [adsetId, setAdsetId] = useState<string | null>(null)
  const [adId, setAdId] = useState<string | null>(null)

  const handleChangeTab = useCallback(
    (nextTab: TableConfigSourceEnum) => {
      // Trường hợp quay lại Campaigns → clear cả campaignId & adsetId
      if (nextTab === TableConfigSourceEnum.CAMPAIGNS) {
        goToTabWithQueryChanges(nextTab, { campaignId: null, adsetId: null })
      }
      // Trường hợp quay lại Adsets từ nơi khác (ví dụ từ Ads) → clear adsetId
      else if (nextTab === TableConfigSourceEnum.ADSETS) {
        goToTabWithQueryChanges(nextTab, { adsetId: null })
      }
      // Trường hợp quay lại Adsets từ nơi khác (ví dụ từ Ads) → clear adsetId
      else if (nextTab === TableConfigSourceEnum.ADS) {
        goToTabWithQueryChanges(nextTab, {})
      }
    },
    [goToTabWithQueryChanges],
  )

  const handleViewCampaign = (data: FacebookCampaign) => {
    if (!data.id) return
    setCampaignId(data.id)
    setAdsetId(null)
    setAdId(null)
    setOpenView(true)
  }

  const handleViewAdset = (data: FacebookAdset) => {
    if (!data.id) return
    setCampaignId(data.campaign_id ?? null)
    setAdsetId(data.id)
    setAdId(null)
    setOpenView(true)
  }

  const handleViewAd = (data: FacebookAd) => {
    if (!data.id) return
    setCampaignId(data.campaign_id ?? null)
    setAdsetId(data.adset_id ?? null)
    setAdId(data.id)
    setOpenView(true)
  }

  const TabBody = useMemo(() => {
    switch (selectedTab) {
      case TableConfigSourceEnum.CAMPAIGNS:
        return <FacebookCampaignTab onView={handleViewCampaign} />
      case TableConfigSourceEnum.ADSETS:
        return <FacebookAdsetsTab onView={handleViewAdset} />
      case TableConfigSourceEnum.ADS:
        return <FacebookAdsTab onView={handleViewAd} />
      default:
        return null
    }
  }, [selectedTab])

  return (
    <div className="w-full">
      <div className="px-content pt-3 flex items-center gap-2 bg-slate-100 overflow-hidden">
        {tabs.map(({ key, label, icon }) => {
          const isActive = selectedTab === key
          return (
            <button
              key={key}
              type="button"
              tabIndex={-1}
              onClick={() => handleChangeTab(key)}
              className={clsx(
                "!outline-none px-3 pt-3 pb-2 flex items-center gap-2 text-[0.9rem] leading-none select-none min-w-[220px] font-semibold border-b-[3px] rounded-t-md transition-colors",
                isActive
                  ? "border-primary text-primary bg-primary-bg shadow-2xl"
                  : "border-transparent text-gray-500 hover:text-gray-900 bg-white shadow",
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {icon}
              {label}
            </button>
          )
        })}
      </div>

      <ActiveTableConfigProvider tab={selectedTab}>
        <div className="p-content">
          <FacebookAdChannelTabInner />
          {TabBody}
        </div>
        <FacebookInsightModal
          isOpen={openView}
          setIsOpen={setOpenView}
          campaignId={campaginId}
          adsetId={adsetId}
          adId={adId}
        />
      </ActiveTableConfigProvider>
    </div>
  )
}

function FacebookAdChannelTabInner() {
  const { refetch } = useActiveTableConfig()
  const [isModeOpen, setIsModeOpen] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleChangeActiveConfig = (cfg: TableConfig): void => {
    refetch()
  }

  const handleOpenFacebookCreateModal = (): void => {
    setIsModalOpen(true)
    // setIsModeOpen(true)
  }

  return (
    <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-line px-3 py-2">
      <FacebookBreadcrumb handleOpenFacebookCreateModal={handleOpenFacebookCreateModal} />
      <div className="flex items-center gap-2">
        <TableConfigDropdown onChange={handleChangeActiveConfig} />
        <TableConfigModal />
      </div>
      <Modal title="" isOpen={isModeOpen} onClose={() => setIsModeOpen(false)}>
        <div className="w-[40vw]">asd</div>
      </Modal>
      {/* Tạo nhanh chiến dịch, nhóm quảng cáo, quảng cáo */}
      <FacebookQuickCreateModal isOpen={isModalOpen} setIsOpen={setIsModalOpen} />
    </div>
  )
}
