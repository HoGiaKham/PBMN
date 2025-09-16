"use client"

import { CloudUpload, HardDriveDownload } from "lucide-react"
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
        accept="image/*,video/*"
        onChange={handleChange}
        className="hidden"
        disabled={totalFiles >= 10}
      />
      <button
        type="button"
        onClick={handleClick}
        className="h-[35px] pl-3 pr-4 py-2 leading-0 flex items-center gap-2.5 rounded bg-primary hover:bg-primary-hover text-white text-[0.85rem] font-bold"
      >
        <HardDriveDownload size={18} />
        Tải từ máy tính
      </button>
    </div>
  )
}
