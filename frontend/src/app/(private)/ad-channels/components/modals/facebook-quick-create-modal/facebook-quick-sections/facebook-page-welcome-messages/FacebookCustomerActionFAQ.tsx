"use client"

import { CirclePlus, CircleX } from "lucide-react"
import { BaseTextInput } from "@/components/common/input/BaseTextInput"
import { BaseTextarea } from "@/components/common/input/BaseTextarea"
import { CustomerActionValue, FAQItem } from "./type"

type Props = {
  value: CustomerActionValue
  onChange: (val: CustomerActionValue) => void
  onChangeField: <K extends keyof CustomerActionValue>(
    key: K,
    value: CustomerActionValue[K],
  ) => void
}

export default function FacebookCustomerActionFAQ({ value, onChange, onChangeField }: Props) {
  const maxFAQ = 5
  const { iceBreakers } = value

  const setIceBreakers = (next: FAQItem[]) => {
    console.log(next)

    onChangeField("iceBreakers", next)
  }
  const addFAQ = () => {
    if (iceBreakers.length >= maxFAQ) return
    setIceBreakers([...iceBreakers, { question: "", answer: "" }])
  }
  const removeFAQ = (i: number) => setIceBreakers(iceBreakers.filter((_, idx) => idx !== i))
  const updateFAQ = (i: number, key: keyof FAQItem, v: string) =>
    setIceBreakers(iceBreakers.map((f, idx) => (idx === i ? { ...f, [key]: v } : f)))

  console.log(iceBreakers)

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
            value={faq.question}
            onChange={(v) => updateFAQ(i, "question", v)}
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
        className="inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50"
      >
        <CirclePlus size={16} />
        Thêm câu hỏi
      </button>
    </div>
  )
}
