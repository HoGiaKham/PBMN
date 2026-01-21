"use client"

import Checkbox from "@/components/common/form/Checkbox"
import { showToast } from "@/components/common/ToastMessage"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import {
  executeScheduledActionImmediately,
  rescheduleScheduledAction,
  updateTaskStatus,
  updateTelesalesTask,
} from "@/features/telesales/services/telesales-task.service"
import type { TelesalesTask } from "@/features/telesales/types"
import { PERMISSIONS } from "@/lib/shared/permission.constants"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTelesalesModals } from "../contexts/TelesalesModalsContext"
import { useTelesalesTasks } from "../contexts/TelesalesTasksContext"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"
import TaskTableRow from "./task-table/TaskTableRow"
import { useUserGroupsQuery } from "@/hooks/queries/useUserGroupsQuery"
import { UserGroupRole } from "@/features/user-group/types"

function TaskTableSkeletonRow({ index = 0 }: { index?: number }) {
  return (
    <tr
      className="hover:bg-slate-50"
      style={{
        opacity: 1,
        transition: `opacity 0.15s ease-out ${index * 0.03}s`,
      }}
    >
      <td className="px-2 py-3 border-r border-b border-line text-center">
        <div className="w-6 h-4 bg-slate-200 rounded animate-pulse mx-auto" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line text-center">
        <div className="w-4 h-4 bg-slate-200 rounded animate-pulse mx-auto" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-32" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-24" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-32" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-40" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-28" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-24" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-20" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-36" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-20" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-48" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-20" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-20" />
      </td>
      <td className="px-2 py-3 border-b border-line">
        <div className="h-4 bg-slate-200 rounded animate-pulse w-20" />
      </td>
    </tr>
  )
}

interface TelesalesTaskTableProps {
  onSelectedTasksChange?: (selectedIds: string[]) => void
  onTaskUpdated?: (task: TelesalesTask) => void
}

export default function TelesalesTaskTable({
  onSelectedTasksChange,
  onTaskUpdated,
}: TelesalesTaskTableProps) {
  const { currentUser } = useAuthStore()
  const { tasks, isLoading, isLoadingMore, updateTask } = useTelesalesTasks()
  const { userSettings } = useTelesalesUserSettings()
  const { openOrderModal, openNotesModal, openLogsModal, openCustomerLookup } = useTelesalesModals()
  
  // Lấy user groups để check role lead
  const { data: userGroupsData } = useUserGroupsQuery({
    page: 1,
    limit: 100,
  })
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set())
  const [assigneeLoadingMap, setAssigneeLoadingMap] = useState<Record<string, boolean>>({})
  const [actionUpdatingMap, setActionUpdatingMap] = useState<Record<string, boolean>>({})
  const [customerInfoSavingMap, setCustomerInfoSavingMap] = useState<Record<string, boolean>>({})
  const [executingSchedulerMap, setExecutingSchedulerMap] = useState<Record<string, string | null>>(
    {},
  )
  const [reschedulingSchedulerMap, setReschedulingSchedulerMap] = useState<
    Record<string, string | null>
  >({})

  const scrollContainerRef = useRef<HTMLDivElement>(null)

  // Sử dụng trực tiếp activities từ userSettings (đã được backend filter và format sẵn)
  const activityOptionsCache = useMemo(() => {
    return userSettings?.activitiesByStatus ?? {}
  }, [userSettings])

  const hasPermissionToEdit = useMemo(() => {
    return currentUser?.permissions.includes(PERMISSIONS.MAIN_TELESALE_TASK_UPDATE) ?? false
  }, [currentUser])

  // Kiểm tra xem user có phải admin hoặc lead không
  const isAdminOrLead = useMemo(() => {
    // Check admin permission
    const isAdmin = currentUser?.permissions.includes(PERMISSIONS.ADMIN_SYSTEM) ?? false
    
    // Check lead role từ user groups
    const isLead = userGroupsData?.data?.some((group) =>
      group.members?.some(
        (member) =>
          member.userId === currentUser?.id &&
          (member.role === UserGroupRole.LEAD || member.role === UserGroupRole.MANAGER)
      )
    ) ?? false

    return isAdmin || isLead
  }, [currentUser, userGroupsData])

  // Đồng bộ selectedTaskIds với parent component
  useEffect(() => {
    onSelectedTasksChange?.(Array.from(selectedTaskIds))
  }, [selectedTaskIds, onSelectedTasksChange])

  const handleToggleSelect = useCallback((taskId: string) => {
    setSelectedTaskIds((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(taskId)) {
        newSet.delete(taskId)
      } else {
        newSet.add(taskId)
      }
      return newSet
    })
  }, [])

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const allIds = new Set(tasks.map((t) => t.id))
        setSelectedTaskIds(allIds)
      } else {
        setSelectedTaskIds(new Set())
      }
    },
    [tasks],
  )

  const handleAssigneeChange = useCallback(
    async (
      task: TelesalesTask,
      newUserId?: string | null,
      newGroupId?: string | null,
      newFlowId?: string | null,
    ) => {
      // Kiểm tra xem có thay đổi không
      const userIdChanged = newUserId !== task.assignedUserId
      const groupIdChanged = newGroupId !== task.groupUserId
      const flowIdChanged = newFlowId !== task.flowId

      if (!userIdChanged && !groupIdChanged && !flowIdChanged) {
        return
      }

      setAssigneeLoadingMap((prev) => ({ ...prev, [task.id]: true }))
      try {
        const updatePayload: {
          assignedUserId?: string
          groupUserId?: string | null
          flowId?: string | null
        } = {}

        if (userIdChanged) {
          updatePayload.assignedUserId = newUserId ?? undefined
        }

        if (groupIdChanged) {
          updatePayload.groupUserId = newGroupId ?? undefined
        }

        if (flowIdChanged) {
          updatePayload.flowId = newFlowId ?? undefined
        }

        const updated = await updateTelesalesTask(task.id, updatePayload)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã cập nhật người đảm nhận",
        })
        updateTask(updated)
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
    [onTaskUpdated, updateTask],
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
        updateTask(updated)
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
    [onTaskUpdated, updateTask],
  )

  const handleSaveCustomerInfo = useCallback(
    async (
      taskId: string,
      updates: { customerName?: string; phone?: string },
      onSuccess?: () => void,
    ) => {
      setCustomerInfoSavingMap((prev) => {
        // Check if already saving
        if (prev[taskId]) return prev
        return { ...prev, [taskId]: true }
      })

      try {
        const updated = await updateTelesalesTask(taskId, updates)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã cập nhật thông tin khách hàng",
          content: "Thông tin khách hàng đã được cập nhật thành công",
        })
        updateTask(updated)
        onTaskUpdated?.(updated)
        onSuccess?.()
      } catch (error: any) {
        console.error("Failed to update customer info:", error)
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể cập nhật thông tin khách hàng",
          content: error?.message || "Vui lòng thử lại sau",
        })
        throw error // Re-throw để component con có thể handle reset state
      } finally {
        setCustomerInfoSavingMap((prev) => {
          const next = { ...prev }
          delete next[taskId]
          return next
        })
      }
    },
    [onTaskUpdated, updateTask],
  )

  const handleExecuteScheduledAction = useCallback(
    async (taskId: string, jobId: string) => {
      const executingJobId = executingSchedulerMap[taskId]
      if (executingJobId) return

      setExecutingSchedulerMap((prev) => ({ ...prev, [taskId]: jobId }))
      try {
        const updated = await executeScheduledActionImmediately(taskId, jobId)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã thực thi scheduled action",
          content: "Đã thực thi scheduled action thành công",
        })
        updateTask(updated)
        onTaskUpdated?.(updated)
      } catch (error: any) {
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể thực thi scheduled action",
          content: error?.message || "Vui lòng thử lại sau",
        })
      } finally {
        setExecutingSchedulerMap((prev) => {
          const next = { ...prev }
          delete next[taskId]
          return next
        })
      }
    },
    [executingSchedulerMap, onTaskUpdated, updateTask],
  )

  const handleRescheduleScheduledAction = useCallback(
    async (taskId: string, jobId: string, delayMs: number) => {
      const reschedulingJobId = reschedulingSchedulerMap[taskId]
      if (reschedulingJobId) return

      if (!delayMs || delayMs < 1000) {
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Delay không hợp lệ",
          content: "Delay phải tối thiểu 1 giây (1000ms)",
        })
        return
      }

      setReschedulingSchedulerMap((prev) => ({ ...prev, [taskId]: jobId }))
      try {
        const updated = await rescheduleScheduledAction(taskId, jobId, delayMs)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã reschedule scheduled action",
          content: "Đã cập nhật thời gian thực thi thành công",
        })
        updateTask(updated)
        onTaskUpdated?.(updated)
      } catch (error: any) {
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể reschedule scheduled action",
          content: error?.message || "Vui lòng thử lại sau",
        })
      } finally {
        setReschedulingSchedulerMap((prev) => {
          const next = { ...prev }
          delete next[taskId]
          return next
        })
      }
    },
    [reschedulingSchedulerMap, onTaskUpdated, updateTask],
  )

  const totalCols = isAdminOrLead ? 14 : 12

  return (
    <div className="w-full bg-white overflow-hidden h-full">
      <div
        ref={scrollContainerRef}
        className="overflow-x-scroll overflow-y-scroll custom-scrollbar h-full"
      >
        <table className="w-full border-separate table-fixed border-spacing-0">
          <colgroup>
            {/* Index */}
            <col style={{ width: "48px" }} />
            {/* Checkbox - chỉ hiện với admin/lead */}
            {isAdminOrLead &&<col style={{ width: "48px" }} />}
            {/* Nguồn dữ liệu & Ngày tạo */}
            <col style={{ width: "250px" }} />
            {/* Khách hàng */}
            <col style={{ width: "150px" }} />
            {/* Tin nhắn khách hàng */}
            <col style={{ width: "170px" }} />
            {/* Ghi chú */}
            <col style={{ width: "200px" }} />
            {/* Hành động */}
            <col style={{ width: "180px" }} />
            {/* Đơn hàng */}
            <col style={{ width: "120px" }} />
            {/* Trạng thái */}
            <col style={{ width: "140px" }} />
             {/* Người đảm nhận */}
             <col style={{ width: "150px" }} />
             {/* Sản phẩm trong đơn */}
            <col style={{ width: "320px" }} />
            {/* Lịch chuyển trạng thái */}
            <col style={{ width: "180px" }} />
            {/* Nhân viên quảng cáo - chỉ hiện với admin/lead */}
            {isAdminOrLead && <col style={{ width: "130px" }} />}
            {/* Ngày cập nhật */}
            <col style={{ width: "130px" }} />
          </colgroup>
          <thead className="sticky top-0 z-[50] bg-slate-100 text-slate-800 text-[0.8rem] font-semibold tracking-tight">
            <tr className="">
              <th className="px-2 py-2.5 border-r border-b border-line text-center">#</th>
              {isAdminOrLead && (<th className="px-2 py-2.5 border-r border-b border-line text-center flex items-center justify-center">
                <Checkbox
                  checked={tasks.length > 0 && selectedTaskIds.size === tasks.length}
                  onChange={(e) => handleSelectAll(e)}
                />
              </th>)}
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Nguồn dữ liệu & Ngày tạo
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">Khách hàng</th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Tin nhắn khách hàng
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">Ghi chú</th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">Hành động</th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">Đơn hàng</th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">Trạng thái</th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Người đảm nhận
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Sản phẩm trong đơn
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Lịch chuyển trạng thái
              </th>
              {isAdminOrLead && (
                <th className="px-2 py-2.5 border-r border-b border-line text-left">
                  Nhân viên quảng cáo
                </th>
              )}
              <th className="px-2 py-2.5 border-r border-b border-line text-left">Ngày cập nhật</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <>
                {Array.from({ length: 20 }).map((_, index) => (
                  <TaskTableSkeletonRow key={`skeleton-${index}`} index={index} />
                ))}
              </>
            ) : tasks.length === 0 ? (
              <tr>
                <td colSpan={totalCols} className="px-3 py-8 text-center text-xs text-gray-500">
                  Không có dữ liệu
                </td>
              </tr>
            ) : (
              <>
                {tasks.map((task, index) => {
                  const fromStatusKey = task.statusId ?? "null"
                  const activityOptions = activityOptionsCache[fromStatusKey] ?? []
                  const assigneeLoading = !!assigneeLoadingMap[task.id]
                  const actionUpdating = !!actionUpdatingMap[task.id]

                  return (
                    <TaskTableRow
                      key={task.id}
                      task={task}
                      index={index}
                      isSelected={selectedTaskIds.has(task.id)}
                      onToggleSelect={handleToggleSelect}
                      onOpenOrderModal={openOrderModal}
                      onOpenNotesModal={openNotesModal}
                      onOpenLogsModal={openLogsModal}
                      onOpenCustomerLookup={openCustomerLookup}
                      onAssigneeChange={handleAssigneeChange}
                      onActionChange={handleActionChange}
                      onTaskUpdated={(updatedTask) => {
                        updateTask(updatedTask)
                        onTaskUpdated?.(updatedTask)
                      }}
                      onSaveCustomerInfo={handleSaveCustomerInfo}
                      customerInfoSaving={!!customerInfoSavingMap[task.id]}
                      onExecuteScheduledAction={handleExecuteScheduledAction}
                      onRescheduleScheduledAction={handleRescheduleScheduledAction}
                      executingSchedulerId={executingSchedulerMap[task.id] || null}
                      reschedulingSchedulerId={reschedulingSchedulerMap[task.id] || null}
                      activityOptions={activityOptions}
                      assigneeLoading={assigneeLoading}
                      actionUpdating={actionUpdating}
                      hasPermissionToEdit={hasPermissionToEdit}
                      isAdminOrLead={isAdminOrLead}
                    />
                  )
                })}
              </>
            )}

            {/* Loading More Skeleton Row */}
            {isLoadingMore && (
              <>
                {Array.from({ length: 5 }).map((_, index) => (
                  <TaskTableSkeletonRow key={`loading-more-${index}`} index={index} />
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
