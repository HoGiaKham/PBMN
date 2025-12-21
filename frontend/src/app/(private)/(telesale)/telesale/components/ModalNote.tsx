"use client"

import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { addTelesalesTaskNote } from "@/features/telesales/services/telesales-task.service"
import { formatDate } from "@/lib/server"
import clsx from "clsx"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useTelesalesModals } from "../contexts/TelesalesModalsContext"
import { useTelesalesTasks } from "../contexts/TelesalesTasksContext"

export default function ModalNote() {
  const { activeNotesTask, closeNotesModal, noteSubmittingMap, setNoteSubmitting } =
    useTelesalesModals()
  const { updateTask } = useTelesalesTasks()

  const task = activeNotesTask
  const submitting = task ? !!noteSubmittingMap[task.id] : false
  const [content, setContent] = useState("")
  const isReadOnly = task ? task.isEditable === false : false

  useEffect(() => {
    setContent("")
  }, [task?.id])

  const sortedNotes = useMemo(() => {
    if (!task?.notes) return []
    return [...task.notes].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  }, [task])

  const handleSubmit = useCallback(async () => {
    const trimmed = content.trim()
    if (!trimmed || !task) return

    setNoteSubmitting(task.id, true)
    try {
      const updated = await addTelesalesTaskNote(task.id, trimmed)
      showToast({
        type: "SUCCESS",
        status: "success",
        title: "Đã thêm ghi chú",
      })
      updateTask(updated)
      setContent("")
    } catch (error: any) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Không thể thêm ghi chú",
        content: error?.message || "Vui lòng thử lại sau",
      })
    } finally {
      setNoteSubmitting(task.id, false)
    }
  }, [content, task, setNoteSubmitting, updateTask])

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
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{note.content}</p>
                </div>
              )
            })
          )}
        </div>

        {!isReadOnly && (
          <div className="border-t border-line p-4 space-y-2">
            <label className="text-xs font-medium text-gray-600">Thêm ghi chú mới</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.shiftKey) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              rows={4}
              placeholder="Nhập ghi chú... (Shift + Enter để lưu nhanh)"
              className="w-full rounded border border-line text-sm text-gray-700 px-3 py-2 focus:outline-none focus:ring-1 focus:ring-primary/60 bg-white"
              disabled={submitting}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={closeNotesModal}
                disabled={submitting}
                className="px-3 py-1.5 text-xs border border-line rounded-md text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || !content.trim()}
                className={clsx(
                  "px-4 py-1.5 rounded-md text-xs font-semibold transition-colors",
                  submitting || !content.trim()
                    ? "bg-gray-100 text-gray-400 border border-line cursor-not-allowed"
                    : "bg-primary text-white border border-primary hover:bg-primary-dark",
                )}
              >
                {submitting ? "Đang lưu..." : "Lưu ghi chú"}
              </button>
            </div>
          </div>
        )}
        {isReadOnly && (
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
        )}
      </div>
    </Modal>
  )
}
