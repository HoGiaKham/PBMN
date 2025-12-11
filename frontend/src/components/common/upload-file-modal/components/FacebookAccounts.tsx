"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { useAdChannelsQuery } from "@/hooks/queries/useAdChannelsQuery"
import { useState } from "react"
import FacebookFileUploader from "./FacebookFileUploader"
import FacebookImagesTab from "./FacebookImagesTab"
import FacebookVideosTab from "./FacebookVideosTab"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"

type Props = {
  multiple?: boolean
  adChannel?: string
  type?: "image" | "video"
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (files: UnifiedMediaFile | UnifiedMediaFile[]) => void
}

export default function FacebookAccounts({
  multiple = true,
  adChannel,
  type,
  onPreviewFile,
  onSelectFile,
}: Props) {
  const { data: adChannels, isLoading: isLoadingAccounts } = useAdChannelsQuery({ isActive: true })
  const [selectedAdChannelId, setSelectedAdChannelId] = useState(adChannel)
  const [activeTab, setActiveTab] = useState<string>(type ?? "video")
  const [videoRefreshKey, setVideoRefreshKey] = useState(0)
  const [imageRefreshKey, setImageRefreshKey] = useState(0)

  if (isLoadingAccounts) return <p>Đang tải danh sách tài khoản...</p>
  if (!adChannels?.length) return <p>Không có tài khoản Facebook nào khả dụng.</p>

  const selectedAccount = adChannels.find((a) => a.id === selectedAdChannelId) || adChannels[0]

  return (
    <div className="bg-white rounded">
      <div className="mb-4">
        <FacebookFileUploader
          accountId={selectedAccount.accountAdChannels?.[0]?.accountId}
          adChannelId={selectedAccount.accountAdChannels?.[0]?.adChannelId}
          providerAdChannelId={selectedAccount.adProviderId}
          accept={activeTab === "video" ? "video/*" : "image/*"}
          onUploaded={() => {
            if (activeTab === "video") setVideoRefreshKey((k) => k + 1)
            if (activeTab === "image") setImageRefreshKey((k) => k + 1)
          }}
        />
      </div>
      {/* Dropdown chọn account */}
      <div className="mb-4 flex items-center gap-2">
        <DefaultSelectDropdown
          disabled={!!type}
          value={activeTab}
          options={[
            { value: "video", label: "Video" },
            { value: "image", label: "Hình ảnh" },
          ]}
          onChange={(opt) => setActiveTab(opt.value)}
          getLabel={(opt) => opt.label}
          getValue={(opt) => opt.value}
          className="max-w-[200px]"
          buttonClassName="max-w-[200px]"
        />
        <DefaultSelectDropdown
          disabled={!!adChannel}
          value={selectedAccount?.id}
          options={adChannels}
          onChange={(opt) => setSelectedAdChannelId(opt.id)}
          getLabel={(opt) => opt.adProviderName}
          getValue={(opt) => opt.id}
          className="max-w-[400px]"
          buttonClassName="max-w-[400px]"
        />
      </div>

      {/* Nội dung tab */}
      {activeTab === "video" ? (
        <FacebookVideosTab
          accountId={selectedAccount?.adProviderId}
          internalAccountId={selectedAccount?.accountAdChannels?.[0]?.accountId}
          internalAdChannelId={selectedAccount?.accountAdChannels?.[0]?.adChannelId}
          accessToken={selectedAccount?.accountAdChannels?.[0]?.accessToken}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
          multiSelect={multiple}
          refreshKey={videoRefreshKey}
        />
      ) : (
        <FacebookImagesTab
          accountId={selectedAccount?.adProviderId}
          internalAccountId={selectedAccount?.accountAdChannels?.[0]?.accountId}
          internalAdChannelId={selectedAccount?.accountAdChannels?.[0]?.adChannelId}
          accessToken={selectedAccount?.accountAdChannels?.[0]?.accessToken}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
          multiSelect={multiple}
          refreshKey={imageRefreshKey}
        />
      )}
    </div>
  )
}
