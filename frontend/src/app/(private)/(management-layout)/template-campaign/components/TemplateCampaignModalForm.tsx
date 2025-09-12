"use client"

import Button from "@/components/common/button/Button"
import { BASE_LABEL_CLASS, BaseTextInput, BaseTextarea } from "@/components/common/form"
import clsx from "clsx"
import { useState } from "react"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { createOrUpdateTemplateCampaign } from "@/features/marketing/template-campaign/services/template-campaign.service"

type Props = {
  campaign?: TemplateCampaign
  onClose: () => void
  onSuccess: () => void
}

export default function TemplateCampaignModalForm({ campaign, onClose, onSuccess }: Props) {
  const [name, setName] = useState(campaign?.name || "")
  const [config, setConfig] = useState<string>(
    campaign
      ? JSON.stringify(campaign.config, null, 2)
      : JSON.stringify({ campaign: {}, adset: {}, ad: {} }, null, 2),
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      let parsed
      try {
        parsed = JSON.parse(config)
      } catch (err) {
        alert("Config không hợp lệ, vui lòng nhập JSON hợp lệ")
        return
      }

      await createOrUpdateTemplateCampaign({
        id: campaign?.id,
        name,
        config: parsed,
      })

      onSuccess()
      onClose()
    } catch (error) {
      console.error("Lưu template campaign thất bại:", error)
      alert("Có lỗi xảy ra khi lưu Template Campaign")
    }
  }

  return (
    <div className="w-[800px] h-[70vh] bg-white rounded-md">
      <form
        onSubmit={handleSubmit}
        className="px-4 py-3 space-y-4 h-full overflow-auto custom-scrollbar"
      >
        <div>
          <BaseTextInput label="Tên Template" required value={name} onChange={setName} />
        </div>

        <div>
          <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Config JSON</p>
          <BaseTextarea
            rows={12}
            value={config}
            onChange={setConfig}
            className="font-mono text-sm"
          />
          <p className="text-xs text-slate-500 mt-1">
            Bao gồm: <code>campaign</code>, <code>adset</code>, <code>ad</code>
          </p>
        </div>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6">
            {campaign ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}
