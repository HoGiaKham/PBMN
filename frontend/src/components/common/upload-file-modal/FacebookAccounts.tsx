"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { useAdChannelsQuery } from "@/hooks/queries/useAdChannelsQuery"
import { useState } from "react"
import FacebookFileUploader from "./FacebookFileUploader"
import FacebookImagesTab from "./FacebookImagesTab"
import FacebookVideosTab from "./FacebookVideosTab"
import { UnifiedMediaFile } from "./UploadFileModal"

type Props = {
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (file: UnifiedMediaFile | UnifiedMediaFile[]) => void
}

export default function FacebookAccounts({ onPreviewFile, onSelectFile }: Props) {
  const { data: adChannels, isLoading: isLoadingAccounts } = useAdChannelsQuery({ isActive: true })
  const [accountId, setAccountId] = useState("accountId")
  const [activeTab, setActiveTab] = useState("video")

  if (isLoadingAccounts) return <p>Đang tải danh sách tài khoản...</p>
  if (!adChannels?.length) return <p>Không có tài khoản Facebook nào khả dụng.</p>

  const selectedAccount = adChannels.find((a) => a.adProviderId === accountId) || adChannels[0]
  console.log(selectedAccount);

  return (
    <div className="bg-white rounded">
      <div className="mb-4">
        <FacebookFileUploader
          accountId={selectedAccount.accountAdChannels?.[0]?.accountId}
          adChannelId={selectedAccount.accountAdChannels?.[0]?.adChannelId}
          providerAdChannelId={selectedAccount.adProviderId}
          onUploaded={() => {
            console.log("Uploaded from facebook accounts")
          }}
        />
      </div>
      {/* Dropdown chọn account */}
      <div className="mb-4 flex items-center gap-2">
        <DefaultSelectDropdown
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
          value={selectedAccount?.id}
          options={adChannels}
          onChange={(opt) => setAccountId(opt.adProviderId)}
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
          internalAccountId={selectedAccount?.accountId}
          internalAdChannelId={selectedAccount?.id}
          accessToken={selectedAccount?.accountAdChannels?.[0]?.accessToken}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
          multiSelect={true}
        />
      ) : (
        <FacebookImagesTab
          accountId={selectedAccount?.adProviderId}
          internalAccountId={selectedAccount?.accountId}
          internalAdChannelId={selectedAccount?.id}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
        />
      )}
    </div>
  )
}
