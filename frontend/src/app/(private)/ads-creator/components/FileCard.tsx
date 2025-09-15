"use client"

import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import clsx from "clsx"
import { CircleX } from "lucide-react"
import { memo, useEffect, useState } from "react"
import LazyPreview from "./LazyPreview"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { UploadFile } from "@/lib/shared/types/upload-file.type"
import { AdMetadata } from "@/features/marketing/ads-creator/types/upload-file.type"

interface FileCardProps {
  fileData: UploadFile & { adMetadata: AdMetadata }
  index: number
  onChange: (index: number, field: keyof AdMetadata, value?: string | Date) => void
  onCardChange: (index: number, value: AdMetadata) => void
  onRemove: (index: number) => void
  onToggleGlobal: (index: number, value: boolean) => void
  globalConfig: AdMetadata
  progress?: number
}

const FileCard = memo(function FileCard({
  fileData,
  index,
  onChange,
  onCardChange,
  onRemove,
  onToggleGlobal,
  globalConfig,
  progress,
}: FileCardProps) {
  const { adMetadata } = fileData

  const [localGlobal, setLocalGlobal] = useState<AdMetadata>(globalConfig)

  useEffect(() => {
    setLocalGlobal(globalConfig)
  }, [globalConfig])

  useEffect(() => {
    if (adMetadata.useGlobal) {
      onCardChange(index, localGlobal)
    }
  }, [localGlobal, adMetadata.useGlobal, index, onCardChange])

  return (
    <div>
      <div className="relative flex justify-between items-center w-full">
        <div
          className={clsx(
            "relative flex-1 h-[32px] flex items-center pt-0.5",
            "rounded-t-md border-l border-r border-t border-line bg-white px-4 z-[2]",
          )}
        >
          <span className="flex-1 text-[0.8rem] font-semibold text-primary leading-none">
            Quảng cáo #{index + 1}
          </span>
        </div>
        <button
          type="button"
          tabIndex={-1}
          onClick={() => onRemove(index)}
          className="mr-2 ml-2 rounded-full text-red-800 hover:text-red-800"
        >
          <CircleX size={18} />
        </button>
      </div>

      <div className="relative border border-line rounded-tl-none rounded-md p-4 space-y-3 bg-white">
        <LazyPreview
          name={fileData.originalName}
          size={fileData.size}
          type={fileData.mimeType}
          src={fileData.url}
          alt={fileData.originalName}
        />

        {/* progress bar nếu đang upload */}
        {progress !== undefined && progress < 100 && (
          <div className="w-full bg-gray-200 rounded h-2 overflow-hidden">
            <div
              className="bg-primary h-2 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        <div className="mb-3 mt-4">
          <ToggleSwitch
            label="Cấu hình chung"
            checked={adMetadata.useGlobal}
            onChange={(checked) => onToggleGlobal(index, checked)}
          />
        </div>

        <div>
          <BaseTextInput
            label="Tiêu đề"
            value={adMetadata.title}
            disabled={adMetadata.useGlobal}
            onChange={(value) => onChange(index, "title", value)}
          />
        </div>
        <div>
          <BaseTextarea
            label="Nội dung"
            value={adMetadata.content}
            disabled={adMetadata.useGlobal}
            onChange={(value) => onChange(index, "content", value)}
          />
        </div>
        <div>
          <DateTimePicker
            label="Thời gian chạy"
            defaultValue={adMetadata.timeRun}
            disabled={adMetadata.useGlobal}
            onChange={(value) => onChange(index, "timeRun", value ?? undefined)}
          />
        </div>
      </div>
    </div>
  )
})

export default FileCard
