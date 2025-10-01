"use client"

import IconButton from "@/components/common/button/IconButton"
import { showToast } from "@/components/common/ToastMessage"
import UploadFileModal, {
  UnifiedMediaFile,
} from "@/components/common/upload-file-modal/UploadFileModal"
import { Account } from "@/features/account/types"
import { AdChannel } from "@/features/channel/types"
import { DistanceUnit, FacebookLocation, FacebookLocationType } from "@/features/facebook/types"
import { AdBatchItem, AdCreatorGlobalConfig } from "@/features/marketing/ads-creator/dto"
import { createBatch } from "@/features/marketing/ads-creator/services/ads-creator.service"
import { useAccountsWithAdChannelsQuery } from "@/hooks/queries/useAccountsAdChannelsQuery"
import { useAllowedChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import { usePageWelcomeMessagesQuery } from "@/hooks/queries/usePageWelcomeMessageQuery"
import { useTemplateCampaignsQuery } from "@/hooks/queries/useTemplateCampaignsQuery"
import { CloudUpload, Trash2, Video } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import AdAccountDropdown from "../../../components/common/AdAccountDropdown"
import { BatchModal } from "./components/BatchModal"
import FileCard from "./components/FileCard"
import GlobalConfigSidebar from "./components/GlobalConfigSidebar"

export interface TempTemplateCampaign {
  includedLocations: FacebookLocation[]
  excludedLocations: FacebookLocation[]
}

type ModalContext = { mode: "add" } | { mode: "replace"; cardId: number; type: "image" | "video" }

export default function FacebookAdsCreatorPage() {
  const [items, setItems] = useState<AdBatchItem[]>([])
  const [globalConfig, setGlobalConfig] = useState<AdCreatorGlobalConfig>({
    message: "",
    title: "",
    linkDescription: "",
    enableRandomAge: true,
    enableRandomBudget: true,
  })
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
  const [selectedAdChannel, setSelectedAdChannel] = useState<AdChannel | null>(null)
  const [modalContext, setModalContext] = useState<ModalContext | null>(null)
  const [batches, setBatches] = useState<number[]>([])
  const [batchId, setBatchId] = useState<number | undefined>(undefined)
  const { data: accounts } = useAccountsWithAdChannelsQuery({ isActive: true })
  const { data: templates } = useTemplateCampaignsQuery({ limit: 50, page: 1 })
  const { data: pageWelcomeMessages } = usePageWelcomeMessagesQuery({ limit: 50, page: 1 })
  const { data: allowedChannels } = useAllowedChannelsQuery({
    accountId: selectedAccount?.id ?? null,
    adChannelId: selectedAdChannel?.id ?? null,
  })
  const [tempTemplateCampaign, setTempTemplateCampaign] = useState<TempTemplateCampaign>({
    includedLocations: [],
    excludedLocations: [],
  })

  // chọn account mặc định
  useEffect(() => {
    if (!accounts || accounts.length <= 0) return

    // tìm account đầu tiên có danh sách channel hợp lệ
    const accountWithChannel = accounts.find(
      (acc) => acc.accountAdChannels && acc.accountAdChannels.length > 0,
    )

    if (!accountWithChannel) return

    setSelectedAccount(accountWithChannel)
    setSelectedAdChannel(accountWithChannel.accountAdChannels[0].adChannel)
  }, [accounts])

  const handleOpen = useCallback(() => setModalContext({ mode: "add" }), [])

  const handlePickFile = useCallback((cardId: number, type: "image" | "video") => {
    setModalContext({ mode: "replace", cardId, type })
  }, [])

  const handleClose = useCallback(() => setModalContext(null), [])

  /**
   * Khi user chọn file từ input
   */
  const handleFileChange = useCallback(
    async (itemsSelected: UnifiedMediaFile[]) => {
      if (!modalContext) return

      if (modalContext.mode === "add") {
        // thêm mới nhiều item
        const newItems: AdBatchItem[] = itemsSelected
          .filter((f) => f.url && f.previewImage)
          .map((f) => ({
            title: "",
            message: "",
            linkDescription: "",
            timeStart: undefined,
            useGlobal: true,
            media: { id: String(f.id), url: f.url!, image: f.previewImage! },
          }))

        setItems((prev) => [...prev, ...newItems])
      }

      if (modalContext.mode === "replace") {
        // thay thế đúng card
        const f = itemsSelected[0] // chỉ lấy file đầu tiên
        if (!f?.url) return

        setItems((prev) =>
          prev.map((item, i) =>
            i === modalContext.cardId
              ? {
                  ...item,
                  [modalContext.type === "image" ? "image" : "media"]:
                    modalContext.type === "image"
                      ? {
                          hash: f.hash!,
                          url: f.url!,
                        }
                      : {
                          id: String(f.id),
                          url: f.url!,
                          image: f.previewImage!,
                        },
                }
              : item,
          ),
        )
      }
    },
    [modalContext],
  )

  /**
   * Khi user bấm Lưu toàn bộ
   */
  const handleSaveAll = useCallback(async () => {
    // validate các field bắt buộc
    if (
      !selectedAccount?.id ||
      !selectedAccount?.providerAccountId ||
      !selectedAdChannel?.id ||
      !selectedAdChannel?.adProviderId
    ) {
      alert("Please select account, channel before saving.")
      return
    }
    if (!globalConfig.templateCampaign) {
      alert("Please template campaign before saving.")
      return
    }
    let batchId: any = null
    try {
      globalConfig.templateCampaign.config.adset.targeting = {
        ...(globalConfig.templateCampaign.config.adset.targeting ?? {}),

        geo_locations: {
          countries: tempTemplateCampaign.includedLocations
            .filter((i) => i.type === FacebookLocationType.COUNTRY)
            .map((i) => i.country_code!),

          regions: tempTemplateCampaign.includedLocations
            .filter((i) => i.type === FacebookLocationType.REGION)
            .map((i) => ({
              key: i.key,
              name: i.name,
              country: i.country_code,
            })),

          cities: tempTemplateCampaign.includedLocations
            .filter((i) => i.type === FacebookLocationType.CITY)
            .map((i) => ({
              key: i.key,
              name: i.name,
              country: i.country_code,
              radius: 80,
              distance_unit: DistanceUnit.KILOMETER,
            })),
        },

        excluded_geo_locations: {
          countries: tempTemplateCampaign.excludedLocations
            .filter((i) => i.type === FacebookLocationType.COUNTRY)
            .map((i) => i.country_code!),

          regions: tempTemplateCampaign.excludedLocations
            .filter((i) => i.type === FacebookLocationType.REGION)
            .map((i) => ({
              key: i.key,
              name: i.name,
              country: i.country_code,
            })),

          cities: tempTemplateCampaign.excludedLocations
            .filter((i) => i.type === FacebookLocationType.CITY)
            .map((i) => ({
              key: i.key,
              name: i.name,
              country: i.country_code,
              radius: 80,
              distance_unit: DistanceUnit.KILOMETER,
            })),
        },
      }

      const response = await createBatch({
        accountId: selectedAccount.id,
        providerAccountId: selectedAccount.providerAccountId,
        adChannelId: selectedAdChannel.id,
        providerAdChannelId: selectedAdChannel.adProviderId,
        globalConfig,
        items,
      })
      batchId = response.batchId
      showToast({
        status: "success",
        type: "SUCCESS",
        title: "Yêu cầu đã được ghi nhận",
        content: `Yêu cầu #${batchId} đã được gửi và đang chờ hệ thống xử lý.`,
      })
    } catch {
      showToast({
        status: "failed",
        type: "ERROR",
        title: "Không thể thực hiện yêu cầu",
        content: "Đã xảy ra lỗi khi gửi yêu cầu tạo quảng cáo. Vui lòng thử lại sau.",
      })
    } finally {
      if (batchId) setBatches((prev) => [batchId, ...prev])
    }
  }, [items, globalConfig, selectedAccount, selectedAdChannel])

  const handleInputChange = useCallback(
    (index: number, field: keyof AdBatchItem, value?: string | Date) => {
      setItems((prev) => prev.map((f, i) => (i === index ? { ...f, [field]: value } : f)))
    },
    [],
  )

  const handleRemoveFile = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const handleClearAll = useCallback(() => {
    setItems([])
  }, [])

  const handleToggleGlobal = useCallback((index: number, value: boolean) => {
    setItems((prev) => prev.map((f, i) => (i === index ? { ...f, useGlobal: value } : f)))
  }, [])

  const handleSelectChannel = (channelId: number, accountId: number) => {
    const account = accounts?.find((acc) => acc.id === accountId) ?? null
    const channel =
      account?.accountAdChannels.find((ch) => ch.adChannel.id === channelId)?.adChannel ?? null

    setSelectedAccount(account)
    setSelectedAdChannel(channel)
  }

  return (
    <section>
      <BatchModal batchId={batchId} onClose={() => setBatchId(undefined)} />
      <div className="flex flex-wrap">
        {/* Main content */}
        <div className="flex-1">
          <div className="w-full bg-white mb-3 py-3 px-content flex items-center justify-between border-b border-line">
            <div className="flex items-center gap-5">
              <AdAccountDropdown
                accounts={accounts}
                selectedAccountId={selectedAccount?.id}
                selectedChannelId={selectedAdChannel?.id}
                onSelectChannel={handleSelectChannel}
              />
            </div>
            <div className="flex items-center gap-2">
              <IconButton
                type="button"
                tabIndex={-1}
                variant="danger"
                onClick={handleClearAll}
                disabled={items.length <= 0}
              >
                <Trash2 size={18} />
                Xóa tất cả
              </IconButton>
              <IconButton type="button" variant="primary" onClick={handleOpen}>
                <Video size={18} />
                Trình quản lý file phương tiện
              </IconButton>
              <IconButton
                type="button"
                variant="success"
                onClick={handleSaveAll}
                disabled={items.length <= 0}
              >
                <CloudUpload size={20} />
                Đăng quảng cáo
              </IconButton>
            </div>
          </div>

          <div className="p-content">
            <div className="grid gap-6 grid-cols-1 md:grid-cols-2 3xl:grid-cols-3">
              {items.map((item, index) => (
                <FileCard
                  key={index}
                  cardId={index}
                  item={item}
                  index={index}
                  onChange={handleInputChange}
                  onRemove={handleRemoveFile}
                  onToggleGlobal={handleToggleGlobal}
                  globalConfig={globalConfig}
                  // onReplaceFile={handleReplaceFile}
                  onPickFile={(cardId, type) => {
                    handlePickFile(cardId, type)
                    console.log("Pick file for card", cardId, "type", type)
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <UploadFileModal
          isOpen={!!modalContext}
          onClose={handleClose}
          onChange={handleFileChange}
          type={
            modalContext?.mode === "add"
              ? "video"
              : modalContext?.mode === "replace"
                ? modalContext.type
                : undefined
          }
          adChannel={selectedAdChannel?.id}
          multiple={modalContext?.mode === "add"}
        />

        {/* Sidebar */}
        <GlobalConfigSidebar
          batches={batches}
          setBatchId={setBatchId}
          globalConfig={globalConfig}
          setGlobalConfig={setGlobalConfig}
          setTempTemplateCampaign={setTempTemplateCampaign}
          templates={templates?.data ?? []}
          pageWelcomeMessages={pageWelcomeMessages?.data ?? []}
          allowedChannels={allowedChannels ?? []}
        />
      </div>
    </section>
  )
}
