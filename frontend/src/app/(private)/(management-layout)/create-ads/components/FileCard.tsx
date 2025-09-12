"use client"

import { memo } from "react"
import LazyPreview from "./LazyPreview"

export interface UploadFile {
  file: File
  title: string
  content: string
  timeRun: string
  previewUrl: string
  useGlobal: boolean
}

interface FileCardProps {
  fileData: UploadFile
  index: number
  onChange: (index: number, field: keyof UploadFile, value: string) => void
  onRemove: (index: number) => void
  onToggleGlobal: (index: number, value: boolean) => void
  globalConfig: { title: string; content: string; timeRun: string }
}

const FileCard = memo(function FileCard({
  fileData,
  index,
  onChange,
  onRemove,
  onToggleGlobal,
  globalConfig,
}: FileCardProps) {
  return (
    <div className="relative border border-line rounded-df p-4 space-y-3 bg-white">
      <span className="absolute top-2 left-2 text-xs font-semibold text-gray-500">
        #{index + 1}
      </span>

      <button
        onClick={() => onRemove(index)}
        className="absolute top-2 right-2 text-red-500 hover:text-red-700 text-sm font-semibold"
      >
        ✕
      </button>

      <LazyPreview type={fileData.file.type} src={fileData.previewUrl} alt={fileData.file.name} />

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={fileData.useGlobal}
          onChange={(e) => onToggleGlobal(index, e.target.checked)}
        />
        Dùng cấu hình chung
      </label>

      {fileData.useGlobal ? (
        <div className="space-y-2 text-left text-sm">
          <p>
            <strong>Tiêu đề:</strong> {globalConfig.title || "-"}
          </p>
          <p>
            <strong>Nội dung:</strong> {globalConfig.content || "-"}
          </p>
          <p>
            <strong>Thời gian chạy:</strong> {globalConfig.timeRun || "-"}
          </p>
        </div>
      ) : (
        <>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Tiêu đề</label>
            <input
              type="text"
              value={fileData.title}
              onChange={(e) => onChange(index, "title", e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm focus:ring focus:ring-yellow-300"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Nội dung</label>
            <textarea
              value={fileData.content}
              onChange={(e) => onChange(index, "content", e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm focus:ring focus:ring-yellow-300"
              rows={3}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Thời gian chạy</label>
            <input
              type="datetime-local"
              value={fileData.timeRun}
              onChange={(e) => onChange(index, "timeRun", e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm focus:ring focus:ring-yellow-300"
            />
          </div>
        </>
      )}
    </div>
  )
})

export default FileCard
