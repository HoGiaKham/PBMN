"use client"

import React, { useState, useCallback, useMemo } from "react"
import {
  TelesalesTask,
  TelesalesUserSettings,
} from "@/features/telesales/types"
import {
  addTelesalesTaskNote,
  updateTelesalesTask,
  updateTaskStatus,
} from "@/features/telesales/services/telesales-task.service"
import { showToast } from "@/components/common/ToastMessage"
import TelesalesTaskOrderModal from "./TelesalesTaskOrderModal"
import TaskTableRow from "./task-table/TaskTableRow"
import NotesModal from "./task-table/NotesModal"
import TaskLogsModal from "./task-table/TaskLogsModal"
import Modal from "@/components/common/modal/Modal"

interface TelesalesTaskTableProps {
  tasks: TelesalesTask[]
  loading?: boolean
  userSettings?: TelesalesUserSettings
  onSelectedTasksChange?: (selectedIds: string[]) => void
  onTaskUpdated?: (task: TelesalesTask) => void
}

export default function TelesalesTaskTable({
  tasks,
  loading = false,
  userSettings,
  onSelectedTasksChange,
  onTaskUpdated,
}: TelesalesTaskTableProps) {
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set())
  const [orderTask, setOrderTask] = useState<TelesalesTask | null>(null)
  const [assigneeLoadingMap, setAssigneeLoadingMap] = useState<Record<string, boolean>>({})
  const [actionUpdatingMap, setActionUpdatingMap] = useState<Record<string, boolean>>({})
  const [noteSubmittingMap, setNoteSubmittingMap] = useState<Record<string, boolean>>({})
  const [notesModalTaskId, setNotesModalTaskId] = useState<string | null>(null)
  const [logsModalTaskId, setLogsModalTaskId] = useState<string | null>(null)

  const activeNotesTask = useMemo(
    () => (notesModalTaskId ? tasks.find((t) => t.id === notesModalTaskId) ?? null : null),
    [tasks, notesModalTaskId],
  )

  const activeLogsTask = useMemo(
    () => (logsModalTaskId ? tasks.find((t) => t.id === logsModalTaskId) ?? null : null),
    [tasks, logsModalTaskId],
  )

  // Function để lấy users từ flowId
  const getUsersFromFlowId = useCallback(
    (flowId: string | null | undefined): Array<{ label: string; value: string }> => {
      if (!flowId || !userSettings?.flows) {
        return []
      }

      const flow = userSettings.flows.find((f) => f.flowId === flowId)
      if (!flow) {
        return []
      }

      // Lấy tất cả users từ các groups trong flow
      const userMap = new Map<string, { label: string; value: string }>()

      flow.groups.forEach((group) => {
        group.users.forEach((user) => {
          if (!userMap.has(user.userId)) {
            userMap.set(user.userId, {
              label: user.fullName || user.username || "Không có tên",
              value: user.userId,
            })
          }
        })
      })

      return Array.from(userMap.values())
    },
    [userSettings],
  )

  // Sử dụng trực tiếp activities từ userSettings (đã được backend filter và format sẵn)
  const activityOptionsCache = useMemo(() => {
    return userSettings?.activitiesByStatus ?? {}
  }, [userSettings])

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

  const handleOpenOrderModal = useCallback((task: TelesalesTask) => {
    setOrderTask(task)
  }, [])

  const handleCloseOrderModal = useCallback(() => {
    setOrderTask(null)
  }, [])

  const handleAssigneeChange = useCallback(
    async (task: TelesalesTask, newUserId?: string | null) => {
      if (!newUserId || newUserId === task.assignedUserId) {
        return
      }
      setAssigneeLoadingMap((prev) => ({ ...prev, [task.id]: true }))
      try {
        const updated = await updateTelesalesTask(task.id, {
          assignedUserId: newUserId,
        })
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã cập nhật người đảm nhận",
        })
        onTaskUpdated?.(updated)
      } catch (error: any) {
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể cập nhật người đảm nhận",
          content: error?.message || "Vui lòng thử lại sau",
        })
      } finally {
        setAssigneeLoadingMap((prev) => {
          const next = { ...prev }
          delete next[task.id]
          return next
        })
      }
    },
    [onTaskUpdated],
  )

  const handleActionChange = useCallback(
    async (task: TelesalesTask, activityId?: string | null) => {
      if (!activityId) return
      setActionUpdatingMap((prev) => ({ ...prev, [task.id]: true }))
      try {
        const updated = await updateTaskStatus(task.id, {
          activityId,
        })
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã cập nhật trạng thái",
        })
        onTaskUpdated?.(updated)
      } catch (error: any) {
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể cập nhật trạng thái",
          content: error?.message || "Vui lòng thử lại sau",
        })
      } finally {
        setActionUpdatingMap((prev) => {
          const next = { ...prev }
          delete next[task.id]
          return next
        })
      }
    },
    [onTaskUpdated],
  )

  const handleAddNote = useCallback(
    async (task: TelesalesTask, content: string) => {
      if (!content.trim()) return
      setNoteSubmittingMap((prev) => ({ ...prev, [task.id]: true }))
      try {
        const updated = await addTelesalesTaskNote(task.id, content.trim())
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã thêm ghi chú",
        })
        onTaskUpdated?.(updated)
      } catch (error: any) {
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể thêm ghi chú",
          content: error?.message || "Vui lòng thử lại sau",
        })
      } finally {
        setNoteSubmittingMap((prev) => {
          const next = { ...prev }
          delete next[task.id]
          return next
        })
      }
    },
    [onTaskUpdated],
  )

  const handleOpenNotesModal = useCallback((taskId: string) => {
    setNotesModalTaskId(taskId)
  }, [])

  const handleCloseNotesModal = useCallback(() => {
    setNotesModalTaskId(null)
  }, [])

  const handleOpenLogsModal = useCallback((taskId: string) => {
    setLogsModalTaskId(taskId)
  }, [])

  const handleCloseLogsModal = useCallback(() => {
    setLogsModalTaskId(null)
  }, [])

  // Tổng số cột: # + Checkbox + Nguồn + Đơn hàng + Khách hàng + Tin nhắn + Người đảm nhận + Trạng thái + Hành động + Scheduled + Notes + Trạng thái vận đơn + Sản phẩm + Ngày tạo + Ngày cập nhật
  const totalCols = 15

  return (
    <div className="w-full bg-white rounded-lg border border-line overflow-hidden">
      <div className="overflow-x-auto overflow-y-auto custom-scrollbar max-h-[calc(100vh-200px)]">
        <table className="w-full border-separate table-fixed border-spacing-0">
          <colgroup>
            <col style={{ width: "48px" }} />
            <col style={{ width: "48px" }} />
            <col style={{ width: "150px" }} />
            <col style={{ width: "190px" }} />
            <col style={{ width: "220px" }} />
            <col style={{ width: "220px" }} />
            <col style={{ width: "170px" }} />
            <col style={{ width: "180px" }} />
            <col style={{ width: "200px" }} />
            <col style={{ width: "240px" }} />
            <col style={{ width: "140px" }} />
            <col style={{ width: "450px" }} />
            <col style={{ width: "200px" }} />
            <col style={{ width: "140px" }} />
            <col style={{ width: "140px" }} />
          </colgroup>
          <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary via-primary-dark to-primary">
            <tr className="">
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-center text-xs font-bold text-white shadow-sm">#</th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-center text-xs font-bold text-white shadow-sm">
                <input
                  type="checkbox"
                  checked={tasks.length > 0 && selectedTaskIds.size === tasks.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="cursor-pointer accent-white"
                />
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Đơn hàng
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Khách hàng
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Tin nhắn khách hàng
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Người đảm nhận
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Trạng thái
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Hành động
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Lịch chuyển trạng thái
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Ghi chú
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Trạng thái vận đơn
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Sản phẩm trong đơn
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Nguồn
              </th>
              <th className="px-2 py-2.5 border-r border-r-white border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Ngày tạo
              </th>
              <th className="px-2 py-2.5 border-b-2 border-primary-dark text-left text-xs font-bold text-white shadow-sm">
                Ngày cập nhật
              </th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={totalCols} className="px-3 py-8 text-center text-xs text-gray-500">
                  Đang tải...
                </td>
              </tr>
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={totalCols} className="px-3 py-8 text-center text-xs text-gray-500">
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              tasks.map((task, index) => {
                const fromStatusKey = task.statusId ?? "null"
                const activityOptions = activityOptionsCache[fromStatusKey] ?? []
                const assigneeLoading = !!assigneeLoadingMap[task.id]
                const actionUpdating = !!actionUpdatingMap[task.id]

                // Lấy users từ flowId của task
                const flowId = (task.metadata as any)?.flowId
                const userOptions = getUsersFromFlowId(flowId)

                return (
                  <TaskTableRow
                    key={task.id}
                    task={task}
                    index={index}
                    isSelected={selectedTaskIds.has(task.id)}
                    onToggleSelect={handleToggleSelect}
                    onOpenOrderModal={handleOpenOrderModal}
                    onOpenNotesModal={handleOpenNotesModal}
                    onOpenLogsModal={handleOpenLogsModal}
                    onAssigneeChange={handleAssigneeChange}
                    onActionChange={handleActionChange}
                    userOptions={userOptions}
                    activityOptions={activityOptions}
                    assigneeLoading={assigneeLoading}
                    actionUpdating={actionUpdating}
                    userSettings={userSettings}
                  />
                )
              })
            )}
          </tbody>
        </table>
      </div>
      <TelesalesTaskOrderModal task={orderTask} isOpen={!!orderTask} onClose={handleCloseOrderModal} />
      <Modal
        isOpen={!!activeNotesTask}
        onClose={handleCloseNotesModal}
        title={`Ghi chú ·  `}
      >
        <NotesModal
          task={activeNotesTask}
          onClose={handleCloseNotesModal}
          onAddNote={(content) => (activeNotesTask ? handleAddNote(activeNotesTask, content) : Promise.resolve())}
          submitting={activeNotesTask ? !!noteSubmittingMap[activeNotesTask.id] : false}
        />
      </Modal>
      <Modal
        isOpen={!!activeLogsTask}
        onClose={handleCloseLogsModal}
        title={`Lịch sử xử lý${activeLogsTask ? ` · ${activeLogsTask.customerName || activeLogsTask.phone || ""}` : ""}`}
      >
        {activeLogsTask && (
          <TaskLogsModal taskId={activeLogsTask.id} />
        )}
      </Modal>
    </div>
  )
}
