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
      <h2 className="text-lg font-semibold mb-3">Quản lý Tài khoản Facebook</h2>

      {/* Dropdown chọn account */}
      <div className="mb-4">
        <DefaultSelectDropdown
          value={selectedAccount?.id}
          options={adChannels}
          onChange={(opt) => setAccountId(opt.adProviderId)}
          getLabel={(opt) => opt.adProviderName}
          getValue={(opt) => opt.id}
        />
      </div>

      {/* Tabs cho video / ảnh */}
      <div className="flex gap-3 mb-4">
        <button
          onClick={() => setActiveTab("video")}
          className={`px-3 py-1 rounded ${
            activeTab === "video" ? "bg-primary text-white" : "bg-gray-100"
          }`}
        >
          Video
        </button>
        <button
          onClick={() => setActiveTab("image")}
          className={`px-3 py-1 rounded ${
            activeTab === "image" ? "bg-primary text-white" : "bg-gray-100"
          }`}
        >
          Hình ảnh
        </button>
      </div>

      {/* Nội dung tab */}
      {activeTab === "video" ? (
        <FacebookVideosTab
          accountId={selectedAccount?.adProviderId}
          internalAccountId={selectedAccount?.accountId}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
        />
      ) : (
        <FacebookImagesTab
          accountId={selectedAccount?.adProviderId}
          internalAccountId={selectedAccount?.accountId}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
        />
      )}
    </div>
  )
}
