"use client"

import MediaLightbox from "@/components/common/modal/MediaLightbox"
import type { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { LuClipboardList as ClipboardList } from "react-icons/lu"
import { useEffect, useState } from "react"
import FacebookAccounts from "./components/FacebookAccounts"
import FacebookPages from "./components/FacebookPages"
import SystemFiles from "./components/SystemFile"
import { useUrlState } from "@/hooks/useUrlState"
import { formatNumber } from "@/lib/server"
import MediaLightboxIframe from "@/components/common/modal/MediaLightboxIframe"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"
import TabButton from "@/components/common/button/TabButton"

export default function MyFilesPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()

  // Sidebar detail
  const [selectedFile, setSelectedFile] = useState<UnifiedMediaFile | null>(null)
  // Lightbox preview
  const [previewFile, setPreviewFile] = useState<LightboxFile | null>(null)

  // đồng bộ tab với query param
  const [currentTab, setCurrentTab] = useUrlState("tab", "system", { resetOthers: true })

  useEffect(() => {
    setHeaderSectionPage({
      title: "File của tôi",
      subTitle: "Theo dõi và quản lý file hệ thống của bạn",
      icon: <ClipboardList className="text-primary" />,
      actions: [],
    })
  }, [setHeaderSectionPage])

  const handleChangeTab = (tab: string) => {
    setCurrentTab(tab)
    setSelectedFile(null)
    setPreviewFile(null)
  }

  return (
    <section className="w-full">
      <div className="flex">
        {/* Danh sách file */}
        <div className="flex-1">
          {/* Tabs */}
          <div className="flex gap-4 px-content pt-content border-b border-line bg-slate-50">
            <TabButton
              active={currentTab === "system"}
              label="Tệp hệ thống"
              onClick={() => handleChangeTab("system")}
            />
            <TabButton
              active={currentTab === "facebook-account"}
              label="Tài khoản Facebook"
              onClick={() => handleChangeTab("facebook-account")}
            />
          </div>
          <div className="p-content">
            {/* Content theo tab */}
            {currentTab === "system" && (
              <SystemFiles onPreviewFile={setPreviewFile} onSelectFile={setSelectedFile} />
            )}

            {currentTab === "facebook-account" && (
              <FacebookAccounts onPreviewFile={setPreviewFile} onSelectFile={setSelectedFile} />
            )}

            {currentTab === "facebook-page" && (
              <FacebookPages onPreviewFile={setPreviewFile} onSelectFile={setSelectedFile} />
            )}
          </div>
        </div>

        {/* Sidebar detail */}
        <div className="min-w-[400px]">
          <div className="w-[400px] border-l border-line p-content fixed right-0 bottom-0 text-slate-800 h-screen-minus-header-section">
            {selectedFile ? (
              <div>
                <h3 className="font-semibold text-lg mb-2">{selectedFile.name}</h3>
                {selectedFile.mimeType && (
                  <p className="text-sm text-gray-600">Loại tệp: {selectedFile.mimeType}</p>
                )}
                {selectedFile.size && (
                  <p className="text-sm text-gray-600">
                    Kích thước: {formatNumber(selectedFile.size)} bytes
                  </p>
                )}
                <p className="text-sm text-gray-600">Nguồn: {selectedFile.sourceType}</p>
                {selectedFile.url && (
                  <p className="text-sm text-gray-600 break-all">URL: {selectedFile.url}</p>
                )}
              </div>
            ) : (
              <p className="text-gray-500">Chọn file để xem chi tiết</p>
            )}
          </div>
        </div>
      </div>

      {/* Modal preview */}
      {previewFile &&
        previewFile.url &&
        selectedFile?.sourceType &&
        (selectedFile?.sourceType === "facebook-video" ? (
          <MediaLightboxIframe url={previewFile.url} onClose={() => setPreviewFile(null)} />
        ) : (
          <MediaLightbox file={previewFile} onClose={() => setPreviewFile(null)} />
        ))}
    </section>
  )
}
