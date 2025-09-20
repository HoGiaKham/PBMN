"use client"

import IconButton from "@/components/common/button/IconButton"
import { HardDriveDownload } from "lucide-react"
import { useRef } from "react"

export default function UploadButton({
  totalFiles,
  onChange,
}: {
  totalFiles: number
  onChange: (files: File[]) => void
}) {
  const inputRef = useRef<HTMLInputElement | null>(null)

  const handleClick = () => {
    inputRef.current?.click()
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return
    const selected = Array.from(e.target.files)

    // Cắt chỉ lấy 10 file
    const limited = selected.slice(0, 10 - totalFiles)

    onChange(limited)
    e.target.value = ""
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="video/*"
        onChange={handleChange}
        className="hidden"
        disabled={totalFiles >= 10}
      />
      <IconButton type="button" tabIndex={-1} variant="primary" onClick={handleClick}>
        <HardDriveDownload size={18} />
        Tải từ máy tính
      </IconButton>
    </div>
  )
}
