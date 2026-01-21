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
        tabIndex={0}
        onClick={() => onOpen()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpen()
          }
        }}
        className="cursor-pointer mof-container"
      >
        <textarea
          readOnly
          value={latestNote}
          rows={2}
          placeholder="Chưa có ghi chú"
          className="txt-mof xt-mof-note w-full bg-gray-50 border border-gray-200 rounded text-xs px-2 py-1.5 resize-none focus:outline-none cursor-pointer custom-scrollbar"
        />
      </div>
    </div>
  )
}

export default React.memo(ColumnNotesContent)
