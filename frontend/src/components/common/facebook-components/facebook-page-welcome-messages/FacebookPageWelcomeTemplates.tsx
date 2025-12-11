"use client"

import {
  deletePageWelcomeMessage,
  getPageWelcomeMessages,
} from "@/features/marketing/facebook-page-welcome-message/services/facebook-page-welcome-message.service"
import type { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import { useEffect, useState } from "react"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"

type Props = {
  value?: PageWelcomeMessage
  onSelect: (config: PageWelcomeMessage) => void
}

export default function FacebookPageWelcomeTemplates({ value, onSelect }: Props) {
  const [templates, setTemplates] = useState<PageWelcomeMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(value?.id || null)

  const loadTemplates = async () => {
    setLoading(true)
    try {
      const data = await getPageWelcomeMessages(1, 100)
      setTemplates(data.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTemplates()
  }, [])

  const handleChange = (id: string) => {
    setSelectedId(id)
    const tpl = templates.find((t) => t.id === id)
    if (tpl) onSelect(tpl)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Xóa mẫu này?")) return
    await deletePageWelcomeMessage(id)
    loadTemplates()
  }

  if (loading) return <p>Đang tải...</p>

  return (
    <div className="w-full">
      <DefaultSelectDropdown
        options={templates}
        getLabel={(opt) => opt.name}
        getValue={(opt) => opt.id}
        value={selectedId}
        onChange={(opt) => handleChange(opt.id)}
        placeholder="Chọn mẫu tin nhắn..."
        noResultsText="Không có mẫu nào"
      />

      {selectedId && (
        <button
          type="button"
          onClick={() => handleDelete(selectedId)}
          className="mt-2 font-semibold rounded border border-red-800 text-red-800 px-3 py-1.5 text-xs hover:bg-red-50"
        >
          Xóa mẫu đang chọn
        </button>
      )}
    </div>
  )
}
