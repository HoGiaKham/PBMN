"use client"

import { useRef } from "react"

export default function UploadButton({ onChange }: { onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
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
        className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 text-sm font-semibold"
      >
        📂 Tải từ máy tính
      </button>
    </div>
  )
}
