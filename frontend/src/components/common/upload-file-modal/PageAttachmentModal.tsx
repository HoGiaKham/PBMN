"use client"

import Modal from "@/components/common/modal/Modal"
import { memo, useCallback, useState } from "react"
import Button from "../button/Button"
import FacebookPageAttachments from "./components/FacebookPageAttachments"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"

export interface PageAttachmentModalProps {
  multiple?: boolean
  pageId?: string
  accessToken?: string
  isOpen: boolean
  onClose: () => void
  onChange: (files: UnifiedMediaFile[]) => void
}

function PageAttachmentModal({
  multiple = true,
  pageId,
  accessToken,
  isOpen,
  onClose,
  onChange,
}: PageAttachmentModalProps) {
  const [files, setFiles] = useState<UnifiedMediaFile[]>([])
  const handleSelectFiles = useCallback((selected: UnifiedMediaFile | UnifiedMediaFile[]) => {
    setFiles(Array.isArray(selected) ? selected : [selected])
  }, [])

  return (
    <Modal title="Facebook Attachments" isOpen={isOpen} onClose={onClose}>
      <div className="w-[60vw] h-[70vh] overflow-auto custom-scrollbar">
        <div className="px-4 pb-3">
          <FacebookPageAttachments
            onSelectFile={handleSelectFiles}
            multiple={multiple}
            pageId={pageId}
            accessToken={accessToken}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="flex gap-2 items-center justify-end border-t border-line p-3">
        {files.length > 0 && (
          <p className="bg-primary-bg text-primary rounded-full text-[0.775rem] font-semibold px-3 py-1 mr-3">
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
          disabled={files.length === 0}
        >
          Xác nhận
        </Button>
      </div>
    </Modal>
  )
}

export default memo(PageAttachmentModal)
