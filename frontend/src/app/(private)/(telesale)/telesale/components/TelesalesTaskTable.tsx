"use client"

import React, { useState, useCallback, useMemo, useRef, useEffect } from "react"
import {
  TelesalesTask,
} from "@/features/telesales/types"
import {
  updateTelesalesTask,
  updateTaskStatus,
} from "@/features/telesales/services/telesales-task.service"
import { showToast } from "@/components/common/ToastMessage"
import TaskTableRow from "./task-table/TaskTableRow"
import { useTelesalesTasks } from "../contexts/TelesalesTasksContext"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"
import { useTelesalesModals } from "../contexts/TelesalesModalsContext"

function TaskTableSkeletonRow() {
  return (
    <tr className="hover:bg-slate-50">
      <td className="px-2 py-3 border-r border-b border-line text-center">
        <div className="w-6 h-4 bg-slate-200 rounded animate-pulse mx-auto" />
      </td>
      <td className="px-2 py-3 border-r border-b border-line text-center">
        <div className="w-4 h-4 bg-slate-200 rounded animate-pulse mx-auto" />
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
        <div className="h-4 bg-slate-200 rounded animate-pulse w-32" />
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
        <div className="h-4 bg-slate-200 rounded animate-pulse w-32" />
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
  const { tasks, isLoading, hasMore, isLoadingMore, loadMore, updateTask } = useTelesalesTasks()
  const { getUsersByFlowId, userSettings } = useTelesalesUserSettings()
  const { openOrderModal, openNotesModal, openLogsModal, openCustomerLookup } = useTelesalesModals()
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set())
  const [assigneeLoadingMap, setAssigneeLoadingMap] = useState<Record<string, boolean>>({})
  const [actionUpdatingMap, setActionUpdatingMap] = useState<Record<string, boolean>>({})
  
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const loadingRef = useRef(false)

  // Function để lấy users từ flowId (convert từ UserInGroup sang Option format)
  const getUsersFromFlowId = useCallback(
    (flowId: string | null | undefined): Array<{ label: string; value: string }> => {
      const users = getUsersByFlowId(flowId)
      return users.map((user) => ({
        label: user.fullName || user.username || "Không có tên",
        value: user.userId,
      }))
    },
    [getUsersByFlowId],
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



  // Intersection Observer để load more khi scroll
  useEffect(() => {
    const container = scrollContainerRef.current
    const sentinel = sentinelRef.current
    if (!container || !sentinel || !loadMore) return

    const observer = new IntersectionObserver(
      async (entries) => {
        const entry = entries[0]
        if (
          entry.isIntersecting &&
          hasMore &&
          !loadingRef.current &&
          !isLoading &&
          !isLoadingMore
        ) {
          loadingRef.current = true
          const prevScrollHeight = container.scrollHeight
          
          await loadMore()

          requestAnimationFrame(() => {
            const newScrollHeight = container.scrollHeight
            container.scrollTop += newScrollHeight - prevScrollHeight
          })

          setTimeout(() => {
            loadingRef.current = false
          }, 300)
        }
      },
      {
        root: container,
        threshold: 0.1,
      },
    )

    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasMore, isLoading, isLoadingMore, loadMore])

  // Tổng số cột: # + Checkbox + Nguồn + Đơn hàng + Khách hàng + Tin nhắn + Người đảm nhận + Trạng thái + Hành động + Scheduled + Notes + Trạng thái vận đơn + Sản phẩm + Ngày tạo + Ngày cập nhật
  const totalCols = 15

  return (
    <div className="w-full bg-white overflow-hidden h-full">
      <div ref={scrollContainerRef} className="overflow-x-auto overflow-y-auto custom-scrollbar h-full">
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
          <thead className="sticky top-0 z-[50] bg-slate-100 text-slate-800 text-[0.775rem] font-semibold tracking-tight">
            <tr className="">
              <th className="px-2 py-2.5 border-r border-b border-line text-center">#</th>
              <th className="px-2 py-2.5 border-r border-b border-line text-center">
                <input
                  type="checkbox"
                  checked={tasks.length > 0 && selectedTaskIds.size === tasks.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  className="cursor-pointer accent-white"
                />
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Đơn hàng
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Khách hàng
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Tin nhắn khách hàng
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Người đảm nhận
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Trạng thái
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Hành động
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Lịch chuyển trạng thái
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Ghi chú
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Trạng thái vận đơn
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Sản phẩm trong đơn
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Nguồn
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Ngày tạo
              </th>
              <th className="px-2 py-2.5 border-r border-b border-line text-left">
                Ngày cập nhật
              </th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <>
                <TaskTableSkeletonRow />
                <TaskTableSkeletonRow />
                <TaskTableSkeletonRow />
                <TaskTableSkeletonRow />
                <TaskTableSkeletonRow />
              </>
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

                // Lấy users từ flowId của task (lấy từ field flowId trực tiếp, không phải từ metadata)
                const flowId = task.flowId
                const userOptions = getUsersFromFlowId(flowId)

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
                    userOptions={userOptions}
                    activityOptions={activityOptions}
                    assigneeLoading={assigneeLoading}
                    actionUpdating={actionUpdating}
                    userSettings={userSettings}
                  />
                )
              })
            )}
            
            {/* Loading More Skeleton Row */}
            {isLoadingMore && <TaskTableSkeletonRow />}
          </tbody>
        </table>

        {/* Sentinel element cho infinite scroll */}
        {hasMore && <div ref={sentinelRef} className="h-2" />}
      </div>
    </div>
  )
}
