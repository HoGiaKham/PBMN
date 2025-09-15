"use client"

import { useCallback, useEffect, useState } from "react"
import { Account } from "@/features/account/types"
import { AdChannel } from "@/features/channel/types"
import { useAccountsWithAdChannelsQuery } from "@/hooks/queries/useAccountsAdChannelsQuery"
import { useTemplateCampaignsQuery } from "@/hooks/queries/useTemplateCampaignsQuery"
import { usePageWelcomeMessagesQuery } from "@/hooks/queries/usePageWelcomeMessageQuery"

import { usePresignedUpload } from "@/hooks/usePresignedUpload"
import FileCard from "./components/FileCard"
import GlobalConfigSidebar from "./components/GlobalConfigSidebar"
import UploadButton from "./components/UploadButton"
import AdAccountDropdown from "../ad-channels/components/dropdowns/AdAccountDropdown"
import { UploadFile } from "@/lib/shared/types/upload-file.type"
import { AdMetadata } from "@/features/marketing/ads-creator/types/upload-file.type"
import { createBatch } from "@/features/marketing/ads-creator/services/ads-creator.service"

export default function FacebookAdsCreatorPage() {
  const [items, setItems] = useState<(UploadFile & { adMetadata: AdMetadata })[]>([])
  const [globalConfig, setGlobalConfig] = useState<AdMetadata>({
    title: "",
    content: "",
    timeRun: new Date(),
    useGlobal: true,
  })
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
  const [selectedAdChannel, setSelectedAdChannel] = useState<AdChannel | null>(null)

  const { data: accounts } = useAccountsWithAdChannelsQuery({ isActive: true })
  const { data: templates } = useTemplateCampaignsQuery({ limit: 50, page: 1 })
  const { data: pageWelcomeMessages } = usePageWelcomeMessagesQuery({ limit: 50, page: 1 })

  const { uploadFile, saveFile, progressMap } = usePresignedUpload()

  // chọn account mặc định
  useEffect(() => {
    if (!accounts || accounts.length <= 0) return
    const account = accounts[0]
    setSelectedAccount(account)
    setSelectedAdChannel(account.accountAdChannels[0].adChannel)
  }, [accounts])

  /**
   * Khi user chọn file từ input
   */
  const handleFileChange = useCallback(
    async (itemsSelected: File[]) => {
      try {
        const uploadPromises = itemsSelected.map(async (f) => {
          const { sessionId, key, size, url } = await uploadFile(f)
          return {
            id: 0, // fake tạm, sẽ được thay khi finalize
            url, // presigned GET hoặc public url trả về từ uploadFile
            sessionId,
            key,
            filename: f.name,
            originalName: f.name,
            mimeType: f.type,
            size,
            createdAt: new Date().toISOString(), // fake tạm
            relativePath: key,
            adMetadata: {
              title: "",
              content: "",
              timeRun: undefined,
              useGlobal: true,
            },
          }
        })

        const results = await Promise.all(uploadPromises)
        setItems((prev) => [...prev, ...results])
      } catch (err) {
        console.error("Upload failed", err)
      }
    },
    [uploadFile],
  )

  /**
   * Khi user bấm Lưu toàn bộ
   */
  const handleSaveAll = useCallback(async () => {
    try {
      const response = await createBatch({
        items: items.map(item => ({
          url: item.url,
          sessionId: item.sessionId,
          size: item.size,
          adMetadata: item.adMetadata
        }))
      })
      console.log(response);
    } catch (error) {
      console.log(error);
    }
  }, [items])

  const handleInputChange = useCallback(
    (index: number, field: keyof AdMetadata, value?: string | Date) => {
      setItems((prev) =>
        prev.map((f, i) =>
          i === index ? { ...f, adMetadata: { ...f.adMetadata, [field]: value } } : f,
        ),
      )
    },
    [],
  )

  const handleCardChange = useCallback((index: number, value: AdMetadata) => {
    setItems((prev) =>
      prev.map((f, i) => (i === index ? { ...f, adMetadata: { ...f.adMetadata, ...value } } : f)),
    )
  }, [])

  const handleRemoveFile = useCallback((index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index))
  }, [])

  const handleClearAll = useCallback(() => {
    setItems([])
  }, [])

  const handleToggleGlobal = useCallback((index: number, value: boolean) => {
    setItems((prev) =>
      prev.map((f, i) =>
        i === index ? { ...f, adMetadata: { ...f.adMetadata, useGlobal: value } } : f,
      ),
    )
  }, [])

  return (
    <section>
      <div className="flex flex-wrap">
        {/* Main content */}
        <div className="flex-1">
          <div className="w-full bg-white mb-3 py-3 px-content flex items-center justify-between border-b border-line">
            <div className="flex items-center gap-5">
              <AdAccountDropdown
                accounts={accounts}
                selectedAccountId={selectedAccount?.id}
                selectedChannelId={selectedAdChannel?.id}
                onSelectChannel={(channelId, accountId) => {
                  console.log(channelId, accountId)
                }}
              />
              <UploadButton totalFiles={items.length} onChange={handleFileChange} />
              <p className="text-sm text-gray-600">Đã chọn {items.length}/10 file</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                tabIndex={-1}
                onClick={handleClearAll}
                disabled={items.length <= 0}
                className="pl-2.5 pr-4 py-2 leading-0 flex items-center gap-2.5 rounded bg-red-500 hover:bg-red-600 text-white text-[0.8rem] font-bold"
              >
                Xóa tất cả
              </button>
              <button
                type="button"
                onClick={handleSaveAll}
                disabled={items.length <= 0}
                className="pl-2.5 pr-4 py-2 leading-0 flex items-center gap-2.5 rounded bg-green-600 hover:bg-green-700 text-white text-[0.8rem] font-bold"
              >
                Lưu
              </button>
            </div>
          </div>

          <div className="p-content">
            <div className="grid gap-6 md:grid-cols-2">
              {items.map((f, index) => (
                <FileCard
                  key={index}
                  fileData={f}
                  index={index}
                  onChange={handleInputChange}
                  onCardChange={handleCardChange}
                  onRemove={handleRemoveFile}
                  onToggleGlobal={handleToggleGlobal}
                  globalConfig={globalConfig}
                  progress={f.id ? undefined : progressMap[f.filename]}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <GlobalConfigSidebar
          globalConfig={globalConfig}
          setGlobalConfig={setGlobalConfig}
          templates={templates?.data ?? []}
          pageWelcomeMessages={pageWelcomeMessages?.data ?? []}
        />
      </div>
    </section>
  )
}
