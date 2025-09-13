"use client"

import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import { creationOptions, PageWelcomeMessageMode } from "./type"
import clsx from "clsx"
import { BASE_LABEL_CLASS } from "@/components/common/form"

type Props = {
  mode: PageWelcomeMessageMode
  onChange: (val: PageWelcomeMessageMode) => void
  className?: string
}

export default function PageWelcomeModeSelect({ mode, onChange, className }: Props) {
  return (
    <div className={`w-full ${className ?? ""}`}>
      <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thiết lập quảng cáo</p>
      <AdvancedSelectDropdown<PageWelcomeMessageMode>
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
