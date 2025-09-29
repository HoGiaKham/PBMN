"use client"

import Modal from "@/components/common/modal/Modal"
import { memo, useCallback, useState } from "react"
import TabButton from "../button/TabButton"
import FacebookAccounts from "./FacebookAccounts"
import SystemFiles from "./SystemFile"
import Button from "../button/Button"

export interface UnifiedMediaFile {
  id: string | number
  name: string
  mimeType?: string
  size?: number
  url?: string
  hash?: string
  previewImage?: string
  sourceType: "system" | "facebook-video" | "facebook-image"
}

type TabKey = "system" | "facebook"

interface UploadFileModalProps {
  multiple?: boolean
  adChannel?: number
  type?: "image" | "video"
  isOpen: boolean
  onClose: () => void
  onChange: (files: UnifiedMediaFile[]) => void
}

function UploadFileModal({
  multiple = true,
  adChannel,
  type,
  isOpen,
  onClose,
  onChange,
}: UploadFileModalProps) {
  const [tab, setTab] = useState<TabKey>("facebook")
  const [files, setFiles] = useState<UnifiedMediaFile[]>([])
  const handleChangeTab = useCallback((next: TabKey) => setTab(next), [])

  const handleSelectFiles = (selected: UnifiedMediaFile | UnifiedMediaFile[]) => {
    if (Array.isArray(selected)) {
      // files là UnifiedMediaFile[]
      setFiles(selected)
    } else {
      // files là UnifiedMediaFile
      setFiles([selected])
    }
  }

  return (
    <Modal title="Quản lý File" isOpen={isOpen} onClose={onClose}>
      <div className="w-[65vw] h-[70vh] overflow-auto custom-scrollbar">
        {/* Tabs */}
        <div className="flex gap-3 mb-4 pt-3 px-3 border-b border-line bg-slate-50">
          <TabButton
            active={tab === "system"}
            label="Tệp hệ thống"
            onClick={() => handleChangeTab("system")}
          />
          <TabButton
            active={tab === "facebook"}
            label="Tài khoản Facebook"
            onClick={() => handleChangeTab("facebook")}
          />
        </div>
        <div className="px-3 pb-3">
          {/* Nội dung */}
          <div className="min-h-[300px]">
            {tab === "system" && (
              <SystemFiles onPreviewFile={() => {}} onSelectFile={(file) => {}} />
            )}

            {tab === "facebook" && (
              <FacebookAccounts
                onPreviewFile={() => {}}
                onSelectFile={handleSelectFiles}
                multiple={multiple}
                adChannel={adChannel}
                type={type}
              />
            )}
          </div>
        </div>
      </div>
      <div className="flex gap-2 items-center justify-end border-t border-line p-3">
        {files.length > 0 && (
          <p className="bg-primary-bg text-primary rounded-full text-sm px-3 py-1 mr-3">
            Đã chọn {files.length} files
          </p>
        )}
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-line bg-white px-3 py-2 text-[13px] hover:bg-gray-50"
        >
          Đóng
        </button>
        <Button
          variant="primary"
          type="button"
          tabIndex={-1}
          onClick={() => {
            onChange(files)
            onClose()
          }}
        >
          Xác nhận
        </Button>
      </div>
    </Modal>
  )
}

export default memo(UploadFileModal)
