"use client"

import React, { useState, useCallback } from "react"
import { TelesalesTask } from "@/features/telesales/types"
import { formatDate } from "@/lib/server"
import clsx from "clsx"
import { LuPlus } from "react-icons/lu"

interface TelesalesTaskTableProps {
  tasks: TelesalesTask[]
  loading?: boolean
  onSelectedTasksChange?: (selectedIds: string[]) => void
}

interface NotesCellProps {
  task: TelesalesTask
  onAddNote?: (taskId: string, note: string) => void
}

function NotesCell({ task, onAddNote }: NotesCellProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [newNote, setNewNote] = useState("")
  const [tempNotes, setTempNotes] = useState<Array<{ content: string; createdAt: string }>>([])

  const allNotes = [
    ...(task.notes || []),
    ...tempNotes.map((note) => ({
      content: note.content,
      createdAt: note.createdAt,
      createdBy: "current-user", // Tạm thời
    })),
  ]

  const handleAddNote = useCallback(() => {
    if (!newNote.trim()) return

    const note = {
      content: newNote.trim(),
      createdAt: new Date().toISOString(),
    }
    setTempNotes((prev) => [...prev, note])
    onAddNote?.(task.id, newNote.trim())
    setNewNote("")
  }, [newNote, task.id, onAddNote])

  if (allNotes.length === 0 && !isExpanded) {
    return (
      <div className="px-3 py-2.5">
        <button
          onClick={() => setIsExpanded(true)}
          className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1"
          title="Thêm ghi chú"
        >
          <LuPlus size={14} />
          <span>Thêm</span>
        </button>
      </div>
    )
  }

  return (
    <div className="px-3 py-2.5">
      <div className="space-y-1">
        {allNotes.length > 0 && (
          <div className="space-y-1 max-h-[100px] overflow-y-auto">
            {allNotes.slice(0, 2).map((note, idx) => (
              <div
                key={idx}
                className="text-xs text-gray-600 bg-gray-50 px-2 py-1 rounded truncate"
                title={note.content}
              >
                {note.content}
              </div>
            ))}
            {allNotes.length > 2 && (
              <div className="text-xs text-gray-400">+{allNotes.length - 2} ghi chú khác</div>
            )}
          </div>
        )}
        {isExpanded ? (
          <div className="space-y-1">
            <textarea
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Nhập ghi chú..."
              className="w-full text-xs border border-line rounded px-2 py-1 resize-none"
              rows={2}
              onKeyDown={(e) => {
                if (e.key === "Enter" && e.ctrlKey) {
                  handleAddNote()
                }
              }}
            />
            <div className="flex items-center gap-1">
              <button
                onClick={handleAddNote}
                className="text-xs px-2 py-0.5 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Lưu
              </button>
              <button
                onClick={() => {
                  setIsExpanded(false)
                  setNewNote("")
                }}
                className="text-xs px-2 py-0.5 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
              >
                Hủy
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setIsExpanded(true)}
            className="text-xs text-gray-500 hover:text-gray-700 flex items-center gap-1"
          >
            <LuPlus size={14} />
            <span>Thêm</span>
          </button>
        )}
      </div>
    </div>
  )
}

export default function TelesalesTaskTable({
  tasks,
  loading = false,
  onSelectedTasksChange,
}: TelesalesTaskTableProps) {
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set())

  const handleToggleSelect = useCallback(
    (taskId: string) => {
      setSelectedTaskIds((prev) => {
        const newSet = new Set(prev)
        if (newSet.has(taskId)) {
          newSet.delete(taskId)
        } else {
          newSet.add(taskId)
        }
        onSelectedTasksChange?.(Array.from(newSet))
        return newSet
      })
    },
    [onSelectedTasksChange]
  )

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const allIds = new Set(tasks.map((t) => t.id))
        setSelectedTaskIds(allIds)
        onSelectedTasksChange?.(Array.from(allIds))
      } else {
        setSelectedTaskIds(new Set())
        onSelectedTasksChange?.([])
      }
    },
    [tasks, onSelectedTasksChange]
  )

  const handleAddNote = useCallback((taskId: string, note: string) => {
    // Tạm thời chỉ log, chưa call API
    console.log("Add note to task:", taskId, note)
  }, [])

  const totalCols = 11 // Index + Checkbox + Phone + Customer + User + AdsUser + Status + Notes + Metadata + Created + Updated

  return (
    <div className="w-full bg-white rounded-lg border border-line overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse table-fixed">
          <colgroup>
            <col style={{ width: "50px" }} />
            <col style={{ width: "50px" }} />
            <col style={{ width: "120px" }} />
            <col style={{ width: "150px" }} />
            <col style={{ width: "120px" }} />
            <col style={{ width: "120px" }} />
            <col style={{ width: "100px" }} />
            <col style={{ width: "200px" }} />
            <col style={{ width: "180px" }} />
            <col style={{ width: "140px" }} />
            <col style={{ width: "140px" }} />
          </colgroup>
          <thead>
            <tr className="bg-slate-50 border-b border-line">
              <th className="px-3 py-2 text-center text-xs font-semibold text-gray-700">
                #
              </th>
              <th className="px-3 py-2 flex items-center justify-center text-xs font-semibold text-gray-700">
                <input
                  type="checkbox"
                  checked={tasks.length > 0 && selectedTaskIds.size === tasks.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="cursor-pointer"
                />
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Số điện thoại
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Tên khách hàng
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Người đảm nhận
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Nhân viên Ads
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Trạng thái
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Notes
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Loại task
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Ngày tạo
              </th>
              <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700">
                Cập nhật
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={totalCols} className="px-3 py-8 text-center text-sm text-gray-500">
                  Đang tải...
                </td>
              </tr>
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={totalCols} className="px-3 py-8 text-center text-sm text-gray-500">
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              tasks.map((task, index) => {
                const isLastRow = index === tasks.length - 1
                const metadataText = task.metadata?.text as string | undefined
                return (
                  <tr
                    key={task.id}
                    className={clsx(
                      "hover:bg-blue-50/30 transition-colors",
                      !isLastRow && "border-b border-line"
                    )}
                  >
                    <td className="px-3 py-2.5 text-center">
                      <div className="text-xs text-gray-500">{index + 1}</div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={selectedTaskIds.has(task.id)}
                        onChange={() => handleToggleSelect(task.id)}
                        className="cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-blue-600 text-sm truncate">{task.phone}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-sm text-gray-700 truncate" title={task.customerName || undefined}>
                        {task.customerName || "-"}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-sm text-gray-700 truncate" title={task.assignedUser?.fullName || task.assignedUser?.username || undefined}>
                        {task.assignedUser?.fullName || task.assignedUser?.username || "-"}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-sm text-gray-700 truncate">
                        {task.adsUser?.fullName || task.adsUser?.username || "-"}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {task.status ? (
                        <span
                          className={clsx(
                            "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                            "bg-blue-100 text-blue-700 border border-blue-200"
                          )}
                        >
                          {task.status.label}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <NotesCell task={task} onAddNote={handleAddNote} />
                    </td>
                    <td className="px-3 py-2.5">
                      {metadataText ? (
                        <div className="text-xs text-gray-700 bg-gray-50 px-2 py-1 rounded truncate" title={metadataText}>
                          {metadataText}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-xs text-gray-600">
                        {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-xs text-gray-600">
                        {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
