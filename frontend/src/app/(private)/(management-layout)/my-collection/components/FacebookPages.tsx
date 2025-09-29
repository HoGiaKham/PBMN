"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { UnifiedMediaFile } from "@/components/common/upload-file-modal/UploadFileModal"
import { useChannelsQuery } from "@/hooks/queries/useChannelsQuery"
import { useUrlState } from "@/hooks/useUrlState"
import FacebookImagesTab from "./FacebookImagesTab"
import FacebookVideosTab from "./FacebookVideosTab"

type Props = {
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (file: UnifiedMediaFile) => void
}

export default function FacebookPages({ onPreviewFile, onSelectFile }: Props) {
  const { data: pages, isLoading: isLoadingPages } = useChannelsQuery({ isActive: true })
  console.log(pages)

  const [pageId, setPageId] = useUrlState("pageId")
  const [activeTab, setActiveTab] = useUrlState("fbPageTab", "video")

  if (isLoadingPages) return <p>Đang tải danh sách trang...</p>
  if (!pages?.length) return <p>Không có trang Facebook nào khả dụng.</p>

  const selectedPage = pages.find((p) => p.providerId === pageId) || pages[0]

  return (
    <div className="bg-white rounded">
      <h2 className="text-lg font-semibold mb-3">Quản lý Trang Facebook</h2>

      {/* Dropdown chọn page */}
      <div className="mb-4">
        <DefaultSelectDropdown
          value={selectedPage?.providerId}
          options={pages}
          onChange={(opt) => setPageId(opt.providerId)}
          getLabel={(opt) => opt.providerName}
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
          accountId={selectedPage?.providerId}
          internalAccountId={selectedPage?.accountId}
          accessToken={selectedPage?.accountChannels?.[0].accessToken}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
        />
      ) : (
        <FacebookImagesTab
          accountId={selectedPage?.providerId}
          internalAccountId={selectedPage?.accountId}
          accessToken={selectedPage?.accountChannels?.[0].accessToken}
          onPreviewFile={onPreviewFile}
          onSelectFile={onSelectFile}
        />
      )}
    </div>
  )
}
