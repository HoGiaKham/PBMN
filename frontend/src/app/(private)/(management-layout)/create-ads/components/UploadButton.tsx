"use client"

import { CloudUpload } from "lucide-react"
import { useRef } from "react"

export default function UploadButton({
  onChange,
}: {
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}) {
  const inputRef = useRef<HTMLInputElement | null>(null)

  const handleClick = () => {
    inputRef.current?.click()
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*,video/*"
        onChange={onChange}
        className="hidden"
      />
      <button
        type="button"
        onClick={handleClick}
        className="pl-2.5 pr-4 py-2 leading-0 flex items-center gap-2.5 rounded bg-primary hover:bg-primary-hover text-white text-[0.8rem] font-bold"
      >
        <CloudUpload size={18} />
        Tải từ máy tính
      </button>
    </div>
  )
}
