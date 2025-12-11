"use client"

import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { LuCircleX as CircleX } from "react-icons/lu"
import type { CustomerActionValue, QuickReplyItem } from "./type"

type Props = {
  value: CustomerActionValue
  onChange: (val: CustomerActionValue) => void
  onChangeField: <K extends keyof CustomerActionValue>(
    key: K,
    value: CustomerActionValue[K],
  ) => void
}

export default function FacebookCustomerActionQuickReplies({ value, onChange }: Props) {
  const maxQuickReplies = 11
  const { quickReplies } = value

  const setQuickReplies = (next: QuickReplyItem[]) => onChange({ ...value, quickReplies: next })
  const addQR = () => {
    if (quickReplies.length >= maxQuickReplies) return
    setQuickReplies([...quickReplies, { title: "" }])
  }
  const removeQR = (i: number) => setQuickReplies(quickReplies.filter((_, idx) => idx !== i))
  const updateQR = (i: number, v: string) =>
    setQuickReplies(quickReplies.map((q, idx) => (idx === i ? { title: v } : q)))

  return (
    <div className="space-y-2">
      {quickReplies.map((qr, i) => (
        <div key={i} className="flex items-center gap-2">
          <BaseTextInput
            value={qr.title}
            onChange={(v) => updateQR(i, v)}
            placeholder={`Trả lời nhanh #${i + 1}`}
            maxLength={20}
          />
          {quickReplies.length > 1 && (
            <button type="button" onClick={() => removeQR(i)} className="text-red-500">
              <CircleX size={16} />
            </button>
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={addQR}
        disabled={quickReplies.length >= maxQuickReplies}
        className="inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-2 text-[0.8rem] leading-normal hover:bg-gray-50 disabled:opacity-50"
      >
        Thêm câu trả lời nhanh
      </button>
    </div>
  )
}
