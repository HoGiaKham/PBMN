"use client"

import { useAdChannelsQuery } from "@/hooks/queries/useAdChannelsQuery"
import { useUrlState } from "@/hooks/useUrlState"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { LightboxFile } from "@/components/common/modal/MediaLightbox"
import FacebookVideosTab from "./FacebookVideosTab"
import FacebookImagesTab from "./FacebookImagesTab"
import { UnifiedMediaFile } from "@/components/common/upload-file-modal/UploadFileModal"

type Props = {
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (file: UnifiedMediaFile) => void
}

export default function FacebookAccounts({ onPreviewFile, onSelectFile }: Props) {
  const { data: adChannels, isLoading: isLoadingAccounts } = useAdChannelsQuery()
  const [accountId, setAccountId] = useUrlState("accountId")
  const [activeTab, setActiveTab] = useUrlState("fbTab", "video")

  if (isLoadingAccounts) return <p>Đang tải danh sách tài khoản...</p>
  if (!adChannels?.length) return <p>Không có tài khoản Facebook nào khả dụng.</p>

  const selectedAccount = adChannels.find((a) => a.adProviderId === accountId) || adChannels[0]

  return (
    <div className="bg-white rounded">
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
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
          accessToken={selectedAccount?.accountAdChannels?.[0]?.accessToken}
        />
      ) : (
        <FacebookImagesTab
          accountId={selectedAccount?.adProviderId}
          internalAccountId={selectedAccount?.accountId}
          internalAdChannelId={selectedAccount?.id}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
          accessToken={selectedAccount?.accountAdChannels?.[0]?.accessToken}
        />
      )}
    </div>
  )
}
