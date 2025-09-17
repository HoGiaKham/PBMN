"use client"

import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { AdBatchItem } from "@/features/marketing/ads-creator/dto"
import clsx from "clsx"
import { CircleX } from "lucide-react"
import { memo, useEffect, useState } from "react"
import LazyPreview from "./LazyPreview"

interface FileCardProps {
  item: AdBatchItem
  index: number
  onChange: (index: number, field: keyof AdBatchItem, value?: string | Date) => void
  onCardChange: (index: number, value: AdBatchItem) => void
  onRemove: (index: number) => void
  onToggleGlobal: (index: number, value: boolean) => void
  globalConfig: AdBatchItem
  onReplaceFile: (index: number, type: "image" | "video", file: File) => void
}

const FileCard = memo(function FileCard({
  item,
  index,
  onChange,
  onCardChange,
  onRemove,
  onToggleGlobal,
  globalConfig,
  onReplaceFile,
}: FileCardProps) {
  const [localGlobal, setLocalGlobal] = useState<AdBatchItem>(globalConfig)

  useEffect(() => {
    setLocalGlobal(globalConfig)
  }, [globalConfig])

  useEffect(() => {
    if (item.useGlobal) {
      onCardChange(index, localGlobal)
    }
  }, [localGlobal, item.useGlobal, index, onCardChange])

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
          image={item.image}
          video={item.media}
          onChange={(type, file) => {
            console.log(type, file);
            onReplaceFile(index, type, file) 
          }}
        />

        <div>
          <BaseTextInput
            label="Tiêu đề"
            value={item.title}
            disabled={item.useGlobal}
            onChange={(value) => onChange(index, "title", value)}
          />
        </div>
        <div>
          <BaseTextInput
            label="Mô tả"
            value={item.linkDescription}
            disabled={item.useGlobal}
            onChange={(value) => onChange(index, "linkDescription", value)}
          />
        </div>
        <div>
          <BaseTextarea
            label="Nội dung"
            value={item.message}
            disabled={item.useGlobal}
            onChange={(value) => onChange(index, "message", value)}
          />
        </div>
        <div>
          <DateTimePicker
            label="Thời gian chạy"
            defaultValue={item.timeStart}
            disabled={item.useGlobal}
            onChange={(value) => onChange(index, "timeStart", value ?? undefined)}
          />
        </div>
        <div className="mt-6">
          <ToggleSwitch
            label="Cấu hình chung"
            checked={item.useGlobal}
            onChange={(checked) => onToggleGlobal(index, checked)}
          />
        </div>
      </div>
    </div>
  )
})

export default FileCard
