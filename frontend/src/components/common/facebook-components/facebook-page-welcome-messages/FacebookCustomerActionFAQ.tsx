"use client"

import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { BaseTextarea } from "@/components/common/form/BaseTextarea"
import { LuCircleX as CircleX } from "react-icons/lu"
import type { CustomerActionValue, FAQItem } from "./type"

type Props = {
  value: CustomerActionValue
  onChange: (val: CustomerActionValue) => void
  onChangeField: <K extends keyof CustomerActionValue>(
    key: K,
    value: CustomerActionValue[K],
  ) => void
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function FacebookCustomerActionFAQ({ value, onChange, onChangeField }: Props) {
  const maxFAQ = 5
  const { iceBreakers } = value

  const setIceBreakers = (next: FAQItem[]) => {
    onChangeField("iceBreakers", next)
  }
  const addFAQ = () => {
    if (iceBreakers.length >= maxFAQ) return
    setIceBreakers([...iceBreakers, { title: "", answer: "" }])
  }
  const removeFAQ = (i: number) => setIceBreakers(iceBreakers.filter((_, idx) => idx !== i))
  const updateFAQ = (i: number, key: keyof FAQItem, v: string) =>
    setIceBreakers(iceBreakers.map((f, idx) => (idx === i ? { ...f, [key]: v } : f)))

  return (
    <div className="space-y-3">
      {iceBreakers.map((faq, i) => (
        <div key={i} className="border border-line rounded-md p-3 bg-white space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-700">Câu hỏi #{i + 1}</p>
            {iceBreakers.length > 1 && (
              <button type="button" onClick={() => removeFAQ(i)} className="text-red-500">
                <CircleX size={16} />
              </button>
            )}
          </div>

          <BaseTextInput
            value={faq.title}
            onChange={(v) => updateFAQ(i, "title", v)}
            placeholder="Nhập câu hỏi…"
            maxLength={80}
          />
          <BaseTextarea
            value={faq.answer}
            onChange={(v) => updateFAQ(i, "answer", v)}
            placeholder="Nhập câu trả lời tự động (không bắt buộc)…"
            maxLength={500}
          />
        </div>
      ))}

      <button
        type="button"
        onClick={addFAQ}
        disabled={iceBreakers.length >= maxFAQ}
        className="inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-2 text-[0.8rem] leading-normal hover:bg-gray-50 disabled:opacity-50"
      >
        Thêm câu hỏi thường gặp
      </button>
    </div>
  )
}
