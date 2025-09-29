"use client"

import { useState, useCallback } from "react"
import IconButton from "@/components/common/button/IconButton"
import { HardDriveDownload } from "lucide-react"
import UploadFileModal from "@/components/common/upload-file-modal/UploadFileModal"

export default function UploadButton({ onChange }: { onChange: (files: File[]) => void }) {
  const [open, setOpen] = useState(false)

  const handleOpen = useCallback(() => setOpen(true), [])
  const handleClose = useCallback(() => setOpen(false), [])

  return (
    <>
      <IconButton type="button" variant="primary" onClick={handleOpen}>
        <HardDriveDownload size={18} />
        Tải lên hoặc chọn video có sẵn
      </IconButton>

      <UploadFileModal isOpen={open} onClose={handleClose} onChange={onChange} />
    </>
  )
}
