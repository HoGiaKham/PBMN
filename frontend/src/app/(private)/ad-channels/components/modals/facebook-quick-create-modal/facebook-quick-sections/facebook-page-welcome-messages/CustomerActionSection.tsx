"use client"

import { CirclePlus, CircleX } from "lucide-react"
import { CustomerAction } from "./CustomerActionSelect"
import { BaseTextarea } from "@/components/common/input/BaseTextarea"
import { BaseTextInput } from "@/components/common/input/BaseTextInput"
import { useState } from "react"

type Props = {
  mode: CustomerAction
}
export default function CustomerActionSection({ mode }: Props) {
  return (
    <div className={`w-full`}>
      {mode === CustomerAction.FQ && (
        <div>
          <CustomerActionFQ />
        </div>
      )}
      {mode === CustomerAction.FAST && <div>FAST</div>}
      {mode === CustomerAction.BUTTON && <div>BUTTON</div>}
    </div>
  )
}

type FAQItem = {
  question: string
  answer: string
}

function CustomerActionFQ() {
  const [faqs, setFaqs] = useState<FAQItem[]>([{ question: "", answer: "" }])

  const updateFaq = (index: number, key: keyof FAQItem, value: string) => {
    setFaqs((prev) => prev.map((f, i) => (i === index ? { ...f, [key]: value } : f)))
  }

  const addFaq = () => {
    if (faqs.length >= 5) return
    setFaqs([...faqs, { question: "", answer: "" }])
  }

  const removeFaq = (index: number) => {
    setFaqs((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-4">
      {faqs.map((faq, i) => (
        <div key={i} className="border border-line rounded-md p-3 space-y-2 bg-white relative">
          <div className="flex justify-between items-center">
            <p className="font-medium">Câu hỏi #{i + 1}</p>
            {faqs.length > 1 && (
              <button type="button" onClick={() => removeFaq(i)} className="text-red-500 text-sm">
                <CircleX size={16} />
              </button>
            )}
          </div>

          <BaseTextInput
            value={faq.question}
            onChange={(v) => updateFaq(i, "question", v)}
            placeholder="Nhập câu hỏi..."
            maxLength={80}
          />
          <div>
            <p className="text-xs text-gray-600 mb-1">
              Tin trả lời tự động · <span className="italic">Không bắt buộc</span>
            </p>
            <BaseTextarea
              value={faq.answer}
              onChange={(v) => updateFaq(i, "answer", v)}
              placeholder="Nhập câu trả lời cho câu hỏi này."
              maxLength={500}
            />
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addFaq}
        disabled={faqs.length >= 5}
        className="inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-1.5 text-sm hover:bg-gray-50"
      >
        <CirclePlus size={16} />
        Thêm câu hỏi
      </button>
    </div>
  )
}
