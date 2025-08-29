"use client"

import SelectDropdown, { Option } from "@/components/common/input/SelectDropdown"
import React from "react"

export enum CustomerAction {
  FQ = "FQ",
  FAST = "FAST",
  BUTTON = "BUTTON",
}

const creationOptions: Option<CustomerAction>[] = [
  { value: CustomerAction.FQ, label: "Câu hỏi thường gặp" },
  { value: CustomerAction.FAST, label: "Câu trả lời nhanh" },
  { value: CustomerAction.BUTTON, label: "Nút" },
]

type Props = {
  mode: CustomerAction
  onChange: (val: CustomerAction) => void
  className?: string
}

export default function CustomerActionSelect({ mode, onChange, className }: Props) {
  return (
    <div className={`w-full ${className ?? ""}`}>
      <p className="text-sm text-slate-900 font-semibold mb-1">Hành động của khách hàng</p>
      <SelectDropdown<CustomerAction>
        options={creationOptions}
        value={mode}
        onChange={(val) => onChange(val)}
        placeholder="Chọn cách tạo"
        buttonClassName="py-2.5"
      />
    </div>
  )
}
