"use client"

import Modal from "@/components/common/modal/Modal"
import { formatDate } from "@/lib/server"
import { useMemo } from "react"
import { useTelesalesModals } from "../../telesale/contexts/TelesalesModalsContext"

export default function ModalNoteMarketing() {
  const { activeNotesTask, closeNotesModal } = useTelesalesModals()

  const task = activeNotesTask

  const sortedNotes = useMemo(() => {
    if (!task?.notes) return []
    return [...task.notes].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  }, [task])

  if (!task) {
    return null
  }

  return (
    <Modal
      isOpen={!!task}
      onClose={closeNotesModal}
      title={`Ghi chú - ${task.customerName || task.phone || "Khách hàng"}`}
    >
      <div className="w-[45vw] max-h-[70vh] flex flex-col bg-white">
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
          {sortedNotes.length === 0 ? (
            <p className="text-xs text-gray-500">Chưa có ghi chú nào.</p>
          ) : (
            sortedNotes.map((note, idx) => {
              const authorName = note.fullName || note.username || "Người dùng"
              return (
                <div key={`${note.createdAt}-${idx}`} className="bg-slate-50 rounded px-3 py-2">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-[0.65rem] text-gray-500">
                      {formatDate(note.createdAt, "HH:mm dd/MM/yyyy")}
                    </p>
                    <p className="text-[0.65rem] font-medium text-gray-700">{authorName}</p>
                  </div>
                  <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                </div>
              )
            })
          )}
        </div>

        <div className="border-t border-line p-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={closeNotesModal}
              className="px-3 py-1.5 text-xs border border-line rounded-md text-slate-600 hover:bg-slate-50"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
