import React from "react"
import ColumnNotesContent from "./ColumnNotesContent"
import type { TelesalesTask } from "@/features/telesales/types"

interface ColumnNotesProps {
  task: TelesalesTask
  onOpenNotesModal: (taskId: string) => void
  disabled?: boolean
}

function ColumnNotes({ task, onOpenNotesModal, disabled = false }: ColumnNotesProps) {
  return (
    <td className="px-2 py-2 border-b border-line align-top">
      <ColumnNotesContent
        notes={task.notes}
        onOpen={() => !disabled && onOpenNotesModal(task.id)}
        disabled={disabled}
      />
    </td>
  )
}

export default React.memo(ColumnNotes)

