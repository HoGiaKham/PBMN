"use client"

import SelectDropdown from "@/components/common/input/SelectDropdown"
import { creationOptions, PageWelcomeMessageMode } from "./type"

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
