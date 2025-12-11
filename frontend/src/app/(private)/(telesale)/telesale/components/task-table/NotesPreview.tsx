import { useMemo } from "react"
import type { TelesalesTask } from "@/features/telesales/types"

interface NotesPreviewProps {
  task: TelesalesTask
  onOpen: () => void
}

export default function NotesPreview({ task, onOpen }: NotesPreviewProps) {
  const latestNote = useMemo(() => {
    if (!task.notes || task.notes.length === 0) return ""
    const sorted = [...task.notes].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    return sorted[0]?.content || ""
  }, [task.notes])

  return (
    <div className="p-0 h-full">
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpen()
          }
        }}
        className="cursor-pointer"
      >
        <textarea
          readOnly
          value={latestNote}
          rows={2}
          placeholder="Chưa có ghi chú"
          className="w-full bg-gray-50 border border-gray-200 rounded text-xs text-gray-700 px-2 py-1.5 resize-none focus:outline-none cursor-pointer"
        />
      </div>
    </div>
  )
}
