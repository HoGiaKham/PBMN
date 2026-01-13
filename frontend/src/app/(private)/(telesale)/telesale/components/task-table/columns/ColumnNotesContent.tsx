import React, { useMemo } from "react"

interface ColumnNotesContentProps {
  notes?: Array<{
    content: string
    createdAt: string
    createdBy: string
    fullName?: string
    username?: string
  }> | null
  onOpen: () => void
  disabled?: boolean
}

function ColumnNotesContent({ notes, onOpen, disabled = false }: ColumnNotesContentProps) {
  const latestNote = useMemo(() => {
    if (!notes || notes.length === 0) return ""
    const sorted = [...notes].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    return sorted[0]?.content || ""
  }, [notes])

  return (
    <div className="p-0 h-full">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && onOpen()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault()
            onOpen()
          }
        }}
        className={disabled ? "cursor-not-allowed" : "cursor-pointer"}
      >
        <textarea
          readOnly
          value={latestNote}
          rows={2}
          placeholder="Chưa có ghi chú"
          disabled={disabled}
          className={
            disabled
              ? "w-full bg-gray-100 border border-gray-200 rounded text-xs text-gray-500 px-2 py-1.5 resize-none focus:outline-none cursor-not-allowed custom-scrollbar"
              : "w-full bg-gray-50 border border-gray-200 rounded text-xs text-gray-700 px-2 py-1.5 resize-none focus:outline-none cursor-pointer custom-scrollbar"
          }
        />
      </div>
    </div>
  )
}

export default React.memo(ColumnNotesContent)
