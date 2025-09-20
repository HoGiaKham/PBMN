"use client"

import PageLoadingOverlay from "@/components/common/overlay/PageLoadingOverlay"
import { showToast } from "@/components/common/ToastMessage"
import { Account } from "@/features/account/types"
import { AdChannel } from "@/features/channel/types"
import { AdBatchItem, AdCreatorGlobalConfig } from "@/features/marketing/ads-creator/dto"
import { createBatch } from "@/features/marketing/ads-creator/services/ads-creator.service"
import { useAccountsWithAdChannelsQuery } from "@/hooks/queries/useAccountsAdChannelsQuery"
import { usePageWelcomeMessagesQuery } from "@/hooks/queries/usePageWelcomeMessageQuery"
import { useTemplateCampaignsQuery } from "@/hooks/queries/useTemplateCampaignsQuery"
import { usePresignedUpload } from "@/hooks/usePresignedUpload"
import { CloudUpload, Trash2 } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import AdAccountDropdown from "../ad-channels/components/dropdowns/AdAccountDropdown"
import { BatchModal } from "./components/BatchModal"
import FileCard from "./components/FileCard"
import GlobalConfigSidebar from "./components/GlobalConfigSidebar"
import UploadButton from "./components/UploadButton"
import IconButton from "@/components/common/button/IconButton"
import { useAllowedChannelsQuery } from "@/hooks/queries/useChannelsQuery"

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

  const { data: accounts } = useAccountsWithAdChannelsQuery({ isActive: true })
  const { data: templates } = useTemplateCampaignsQuery({ limit: 50, page: 1 })
  const { data: pageWelcomeMessages } = usePageWelcomeMessagesQuery({ limit: 50, page: 1 })
  const { data: allowedChannels } = useAllowedChannelsQuery({
    accountId: selectedAccount?.id ?? null,
    adChannelId: selectedAdChannel?.id ?? null,
  })

  const [loadingFile, setLoadingFile] = useState<boolean>(false)
  const { uploadFile, progressMap } = usePresignedUpload()
  const [batches, setBatches] = useState<number[]>([])
  const [batchId, setBatchId] = useState<number | undefined>(undefined)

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

  /**
   * Khi user chọn file từ input
   */
  const handleFileChange = useCallback(
    async (itemsSelected: File[]) => {
      setLoadingFile(true)
      try {
        const uploadPromises = itemsSelected.map(async (f) => {
          const { sessionId, key, size, url } = await uploadFile(f)
          const item: AdBatchItem = {
            title: "",
            message: "",
            linkDescription: "",
            timeStart: undefined,
            useGlobal: true,
            media: {
              url,
              sessionId,
              key,
              filename: f.name,
              originalName: f.name,
              mimeType: f.type,
              size,
              createdAt: new Date().toISOString(),
              relativePath: key,
            },
          }
          return item
        })

        const results = await Promise.all(uploadPromises)
        setItems((prev) => [...prev, ...results])
      } catch (err) {
        console.error("Upload failed", err)
      } finally {
        setLoadingFile(false)
      }
    },
    [uploadFile],
  )

  // Thêm hàm mới để replace file trong 1 item
  const handleReplaceFile = useCallback(
    async (index: number, type: "image" | "video", file: File) => {
      try {
        // gọi upload
        const { sessionId, key, size, url } = await uploadFile(file)

        const newMedia = {
          url,
          sessionId,
          key,
          filename: file.name,
          originalName: file.name,
          mimeType: file.type,
          size,
          createdAt: new Date().toISOString(),
          relativePath: key,
        }

        setItems((prev) =>
          prev.map((item, i) =>
            i === index
              ? {
                  ...item,
                  [type === "image" ? "image" : "media"]: newMedia,
                }
              : item,
          ),
        )
      } catch {
        showToast({
          status: "failed",
          type: "ERROR",
          title: "Xảy ra lỗi trong quá trình lưu dữ liệu",
        })
      }
    },
    [uploadFile],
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

  const showLoading = useMemo(() => {
    return loadingFile || Object.keys(progressMap).length > 0
  }, [loadingFile, progressMap])

  return (
    <section>
      <BatchModal batchId={batchId} onClose={() => setBatchId(undefined)} />
      <PageLoadingOverlay show={showLoading} />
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
              <UploadButton totalFiles={items.length} onChange={handleFileChange} />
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
                  item={item}
                  index={index}
                  onChange={handleInputChange}
                  onRemove={handleRemoveFile}
                  onToggleGlobal={handleToggleGlobal}
                  globalConfig={globalConfig}
                  onReplaceFile={handleReplaceFile}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <GlobalConfigSidebar
          batches={batches}
          setBatchId={setBatchId}
          globalConfig={globalConfig}
          setGlobalConfig={setGlobalConfig}
          templates={templates?.data ?? []}
          pageWelcomeMessages={pageWelcomeMessages?.data ?? []}
          allowedChannels={allowedChannels ?? []}
        />
      </div>
    </section>
  )
}
