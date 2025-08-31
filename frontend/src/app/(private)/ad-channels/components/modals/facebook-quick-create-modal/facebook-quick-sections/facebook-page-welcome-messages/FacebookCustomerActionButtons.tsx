"use client"

import { CirclePlus, CircleX } from "lucide-react"
import { BaseTextInput } from "@/components/common/input/BaseTextInput"
import { CustomerActionValue, ButtonItem } from "./type"

type Props = {
  value: CustomerActionValue
  onChange: (val: CustomerActionValue) => void
  onChangeField: <K extends keyof CustomerActionValue>(
    key: K,
    value: CustomerActionValue[K],
  ) => void
}

export default function FacebookCustomerActionButtons({ value, onChange }: Props) {
  const maxButtons = 5
  const { buttons } = value

  const setButtons = (next: ButtonItem[]) => onChange({ ...value, buttons: next })
  const addBtn = () => {
    if (buttons.length >= maxButtons) return
    setButtons([...buttons, { title: "", type: "postback", payload: "" }])
  }
  const removeBtn = (i: number) => setButtons(buttons.filter((_, idx) => idx !== i))
  const updateBtn = (i: number, key: keyof ButtonItem, v: string) =>
    setButtons(buttons.map((b, idx) => (idx === i ? { ...b, [key]: v } : b)))

  return (
    <div className="space-y-3">
      {buttons.map((btn, i) => (
        <div key={i} className="border rounded-md p-3 bg-white space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-700">Nút #{i + 1}</p>
            {buttons.length > 1 && (
              <button type="button" onClick={() => removeBtn(i)} className="text-red-500">
                <CircleX size={16} />
              </button>
            )}
          </div>

          <BaseTextInput
            value={btn.title}
            onChange={(v) => updateBtn(i, "title", v)}
            placeholder="Tiêu đề nút"
            maxLength={20}
          />

          <div className="flex items-center gap-2">
            <select
              value={btn.type}
              onChange={(e) => updateBtn(i, "type", e.target.value as ButtonItem["type"])}
              className="rounded border border-line px-2 py-1 text-sm"
            >
              <option value="postback">Postback</option>
              <option value="web_url">Web URL</option>
            </select>

            {btn.type === "postback" && (
              <BaseTextInput
                value={btn.payload ?? ""}
                onChange={(v) => updateBtn(i, "payload", v)}
                placeholder="Payload"
              />
            )}

            {btn.type === "web_url" && (
              <BaseTextInput
                value={btn.url ?? ""}
                onChange={(v) => updateBtn(i, "url", v)}
                placeholder="https://…"
              />
            )}
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={addBtn}
        disabled={buttons.length >= maxButtons}
        className="inline-flex items-center gap-2 rounded border border-line bg-white px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50"
      >
        <CirclePlus size={16} />
        Thêm nút
      </button>
    </div>
  )
}
