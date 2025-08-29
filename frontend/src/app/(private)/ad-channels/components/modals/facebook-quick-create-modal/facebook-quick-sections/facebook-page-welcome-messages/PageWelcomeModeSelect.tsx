// components/PageWelcomeModeSelect.tsx
"use client"

import SelectDropdown, { Option } from "@/components/common/input/SelectDropdown"
import React from "react"

export enum PageWelcomeMessageMode {
  TEXT = "TEXT",
  TEXT_AND_IMAGE = "TEXT_AND_IMAGE",
  TEXT_AND_VIDEO = "TEXT_AND_VIDEO",
}

const creationOptions: Option<PageWelcomeMessageMode>[] = [
  { value: PageWelcomeMessageMode.TEXT, label: "Chỉ văn bản" },
  { value: PageWelcomeMessageMode.TEXT_AND_IMAGE, label: "Văn bản và hình ảnh" },
  { value: PageWelcomeMessageMode.TEXT_AND_VIDEO, label: "Văn bản và video" },
]

type Props = {
  mode: PageWelcomeMessageMode
  onChange: (val: PageWelcomeMessageMode) => void
  className?: string
}

export default function PageWelcomeModeSelect({ mode, onChange, className }: Props) {
  return (
    <div className={`w-full ${className ?? ""}`}>
      <p className="text-sm text-slate-900 font-semibold mb-1">Thiết lập quảng cáo</p>
      <SelectDropdown<PageWelcomeMessageMode>
        label="Thiết lập quảng cáo"
        options={creationOptions}
        value={mode}
        onChange={(val) => onChange(val)}
        placeholder="Chọn cách tạo"
        buttonClassName="py-2.5"
      />
    </div>
  )
}
