"use client"

import { broadcastNotification } from "@/features/notification/services/notification-service"
import type { NotificationStatus, NotificationType } from "@/features/notification/types"
import { useState } from "react"

export default function BroadcastFormBasic() {
  const [title, setTitle] = useState("Demo Title")
  const [content, setContent] = useState("Demo Content")
  const [type, setType] = useState<NotificationType>("INFO")
  const [status, setStatus] = useState<NotificationStatus>("default")
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    // validate cơ bản
    if (!title.trim()) return setError("Vui lòng nhập title")
    if (!content.trim()) return setError("Vui lòng nhập content")

    try {
      setPending(true)
      const response = await broadcastNotification({
        title,
        content,
        type,
        status,
      })
      if (response.success) {
        setSuccess("Đã gửi broadcast thành công!")
      } else {
        setSuccess("Đã gửi broadcast thất bại!")
      }
    } catch (err: any) {
      setError(err?.content || "Gửi broadcast thất bại")
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="p-4 border border-line rounded bg-white">
      <h2 className="text-lg font-semibold mb-3">Broadcast Notification</h2>

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border border-line rounded px-3 py-2"
            placeholder="Tiêu đề thông báo"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">content</label>
          <textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full border border-line rounded px-3 py-2"
            placeholder="Nội dung thông báo"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as NotificationType)}
            className="w-full border border-line rounded px-3 py-2"
          >
            <option value="INFO">INFO</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="WARNING">WARNING</option>
            <option value="ERROR">ERROR</option>
            <option value="SYSTEM">SYSTEM</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as NotificationStatus)}
            className="w-full border border-line rounded px-3 py-2"
          >
            <option value="default">Default</option>
            <option value="success">Success</option>
            <option value="done">Done</option>
            <option value="failed">Failed</option>
            <option value="processing">Processing</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={pending}
            className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {pending ? "Đang gửi…" : "Gửi broadcast"}
          </button>

          {success && <span className="text-green-600 text-sm">{success}</span>}
          {error && <span className="text-red-600 text-sm">{error}</span>}
        </div>
      </form>
    </div>
  )
}
