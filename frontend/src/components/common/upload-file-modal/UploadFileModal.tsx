"use client"

import { useCallback, useState, memo, useRef } from "react"
import Modal from "@/components/common/modal/Modal"
import FacebookAccounts from "./FacebookAccounts"
import TabButton from "../button/TabButton"
import SystemFiles from "./SystemFile"
import LocalFileUploader from "./SystemFileUploader"

export interface UnifiedMediaFile {
  id: string | number
  name: string
  mimeType?: string
  size?: number
  url?: string
  previewImage?: string
  sourceType: "system" | "facebook-video" | "facebook-image"
}

type TabKey = "system" | "facebook"

interface UploadFileModalProps {
  isOpen: boolean
  onClose: () => void
  onChange: (files: File[]) => void
}

function UploadFileModal({ isOpen, onClose, onChange }: UploadFileModalProps) {
  const [tab, setTab] = useState<TabKey>("system")
  const inputRef = useRef<HTMLInputElement | null>(null)

  const handleChangeTab = useCallback((next: TabKey) => setTab(next), [])

  const handleSelectFiles = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!e.target.files) return
      const selected = Array.from(e.target.files)
      onChange(selected)
      e.target.value = ""
      onClose()
    },
    [onChange, onClose],
  )

  return (
    <Modal title="Quản lý File" isOpen={isOpen} onClose={onClose}>
      <div className="w-[70vw] h-[70vh] overflow-auto custom-scrollbar">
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
              <SystemFiles onPreviewFile={() => { }} onSelectFile={(file) => { }} />
            )}

            {tab === "facebook" && (
              <FacebookAccounts onPreviewFile={() => { }} onSelectFile={(file) => { }} />
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end border-t border-line p-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded border border-line bg-white px-3 py-2 text-[13px] hover:bg-gray-50"
        >
          Đóng
        </button>
      </div>
    </Modal>
  )
}

export default memo(UploadFileModal)
