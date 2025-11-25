"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { getTelesalesTaskActions } from "@/features/telesales/services/telesales-task-action.service"
import {
  bulkUpdateTelesalesTaskActivities,
  createTelesalesTaskActivity,
  deleteTelesalesTaskActivity,
  getTelesalesTaskActivities,
} from "@/features/telesales/services/telesales-task-activity.service"
import { getAllTelesalesTaskStatuses } from "@/features/telesales/services/telesales-task-status.service"
import { TelesalesTaskAction, TelesalesTaskActivityMetadata, TelesalesTaskStatus } from "@/features/telesales/types"
import { TELESALES_TASK_ACTION_KEY, TELESALES_TASK_ACTIVITY_KEY, TELESALES_TASK_STATUS_KEY } from "@/lib/constants/query-key"
import { queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState } from "react"
import { FaPlus } from "react-icons/fa"
import { LuArrowRight, LuClock, LuRefreshCw, LuSave as Save, LuSettings as Settings, LuX as X } from "react-icons/lu"

type LocalActivity = {
  id: string
  fromStatusId: string | null
  toStatusId: string
  actionId: string | null
  isActive: boolean
  metadata?: TelesalesTaskActivityMetadata
  fromStatus?: TelesalesTaskStatus | null
  toStatus?: TelesalesTaskStatus | null
  action?: TelesalesTaskAction | null
}

type StatusDropdownOption = {
  id: string
  label: string
}

type ActionDropdownOption = {
  id: string
  label: string
}

const EMPTY_STATUS_OPTION: StatusDropdownOption = {
  id: "__none__",
  label: "Không trạng thái",
}


const BEHAVIOR_OPTIONS = [
  { id: "__none__", label: "Không cấu hình hành vi" },
  { id: "complete", label: "Đánh dấu hoàn tất" },
  { id: "scheduler", label: "Kích hoạt scheduler" },
]

const normalizeMetadata = (
  metadata?: TelesalesTaskActivityMetadata,
): TelesalesTaskActivityMetadata => {
  if (!metadata) {
    return null
  }

  const next: TelesalesTaskActivityMetadata = { ...metadata }

  if (next.scheduledActions && next.scheduledActions.length === 0) {
    delete next.scheduledActions
  }

  if (!next.behavior && !next.scheduledActions) {
    return null
  }

  return next
}

export default function TaskActivityTab() {
  const [localActivities, setLocalActivities] = useState<LocalActivity[]>([])
  const [hasChanges, setHasChanges] = useState(false)
  const [isApplying, setIsApplying] = useState(false)

  // Load activities
  const {
    data: activities,
    isLoading: loadingActivities,
    refetch: refetchActivities,
  } = useQuery({
    queryKey: [TELESALES_TASK_ACTIVITY_KEY],
    queryFn: getTelesalesTaskActivities,
    ...queryClientParams,
  })

  // Load all statuses for dropdown
  const {
    data: statuses = [],
    isLoading: loadingStatuses,
    refetch: refetchStatuses,
  } = useQuery({
    queryKey: [TELESALES_TASK_STATUS_KEY, "all"],
    queryFn: () => getAllTelesalesTaskStatuses(),
    ...queryClientParams,
  })

  const statusOptions: StatusDropdownOption[] = useMemo(
    () =>
      statuses.map((status) => ({
        id: status.id,
        label: status.label,
      })),
    [statuses],
  )

  const statusOptionsWithEmpty = useMemo(
    () => [EMPTY_STATUS_OPTION, ...statusOptions],
    [statusOptions],
  )

  const {
    data: actionResponse,
    isLoading: loadingActions,
    refetch: refetchActions,
  } = useQuery({
    queryKey: [TELESALES_TASK_ACTION_KEY],
    queryFn: () => getTelesalesTaskActions({ isActive: true, limit: 200 }),
    ...queryClientParams,
  })

  const actions = useMemo(
    () => actionResponse?.data ?? [],
    [actionResponse?.data],
  )

  const actionOptions: ActionDropdownOption[] = useMemo(
    () =>
      actions.map((action) => ({
        id: action.id,
        label: action.label,
      })),
    [actions],
  )

  const dropdownButtonClass =
    "w-full h-7 px-2 text-xs border border-gray-300 rounded flex items-center justify-between bg-white"

  // Sync local activities with server data
  useEffect(() => {
    if (activities) {
      const mapped = activities.map((a) => ({
        id: a.id,
        fromStatusId: a.fromStatusId ?? null,
        toStatusId: a.toStatusId,
        actionId: a.actionId ?? null,
        action: a.action,
        isActive: a.isActive,
        metadata: a.metadata ?? null,
        fromStatus: a.fromStatus,
        toStatus: a.toStatus,
      }))
      setLocalActivities(mapped)
      setHasChanges(false)
    }
  }, [activities])

  const handleFieldChange = useCallback(
    (id: string, field: keyof LocalActivity, value: any) => {
      setLocalActivities((prev) =>
        prev.map((item) => {
          if (item.id === id) {
            const nextValue =
              field === "metadata" ? normalizeMetadata(value) : value
            return { ...item, [field]: nextValue }
          }
          return item
        }),
      )
      setHasChanges(true)
    },
    [],
  )

  const handleApplyChanges = useCallback(async () => {
    if (isApplying) return
    setIsApplying(true)
    try {
      // Tách activities mới và activities đã tồn tại
      const newActivities = localActivities.filter((a) => a.id.startsWith("new-"))
      const existingActivities = localActivities.filter((a) => !a.id.startsWith("new-"))

      // Tạo activities mới
      for (const activity of newActivities) {
        if (!activity.actionId) {
          throw new Error("Vui lòng chọn action cho mọi activity mới.")
        }
        await createTelesalesTaskActivity({
          fromStatusId: activity.fromStatusId ?? null,
          toStatusId: activity.toStatusId,
          actionId: activity.actionId,
          isActive: activity.isActive,
          metadata: activity.metadata ?? null,
        })
      }

      // Cập nhật activities đã tồn tại
      if (existingActivities.length > 0) {
        const updates = existingActivities.map((activity) => {
          if (!activity.actionId) {
            throw new Error("Vui lòng chọn action cho mọi activity.")
          }
          return {
            id: activity.id,
            fromStatusId: activity.fromStatusId ?? null,
            toStatusId: activity.toStatusId,
            actionId: activity.actionId,
            isActive: activity.isActive,
            metadata: activity.metadata ?? null,
          }
        })
        await bulkUpdateTelesalesTaskActivities(updates)
      }

      showToast({
        title: "Cập nhật workflow",
        content: "Quy trình đã được cập nhật thành công.",
        status: "success",
      })
      setHasChanges(false)
      refetchActivities()
    } catch (err: any) {
      showToast({
        title: "Cập nhật workflow",
        content: err?.message || "Cập nhật thất bại",
        status: "failed",
        type: "ERROR",
      })
    } finally {
      setIsApplying(false)
    }
  }, [isApplying, localActivities, refetchActivities])

  const handleAddNew = useCallback(() => {
    if (statuses.length === 0) {
      showToast({
        title: "Thêm activity",
        content: "Vui lòng tạo ít nhất một trạng thái trước.",
        status: "failed",
        type: "WARNING",
      })
      return
    }

    const defaultAction = actions[0] ?? null

    const newActivity: LocalActivity = {
      id: `new-${Date.now()}`,
      fromStatusId: null,
      toStatusId: statuses[0].id,
      actionId: defaultAction?.id ?? null,
      action: defaultAction,
      isActive: true,
      metadata: null,
    }
    setLocalActivities((prev) => [newActivity, ...prev])
    setHasChanges(true)
  }, [statuses, actions])

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("Bạn có chắc chắn muốn xóa activity này?")) {
        return
      }

      const isNew = id.startsWith("new-")

      if (isNew) {
        // Chỉ xóa khỏi local state nếu là activity mới
        setLocalActivities((prev) => prev.filter((item) => item.id !== id))
        setHasChanges(true)
      } else {
        // Xóa từ server nếu là activity đã tồn tại
        try {
          await deleteTelesalesTaskActivity(id)
          showToast({
            title: "Xóa activity",
            content: "Activity đã được xóa thành công.",
            status: "success",
          })
          refetchActivities()
        } catch (err: any) {
          showToast({
            title: "Xóa activity",
            content: err?.message || "Xóa thất bại",
            status: "failed",
            type: "ERROR",
          })
        }
      }
    },
    [refetchActivities],
  )

  const isLoading = loadingActivities || loadingStatuses || loadingActions

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      refetchActivities(),
      refetchStatuses(),
      refetchActions(),
    ])
    showToast({
      title: "Làm mới",
      content: "Dữ liệu đã được tải lại thành công.",
      status: "success",
    })
  }, [refetchActivities, refetchStatuses, refetchActions])

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-sm font-bold text-slate-800">Cấu hình quy trình</h1>
          <p className="text-xs text-slate-500 mt-1">
            Cấu hình các trạng thái có thể chuyển đổi trong workflow
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={handleRefresh}
            disabled={isLoading}
            className="outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 border border-gray-300 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Làm mới dữ liệu"
          >
            <LuRefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span>Làm mới</span>
          </button>
          {hasChanges && (
            <button
              type="button"
              tabIndex={-1}
              onClick={handleApplyChanges}
              disabled={isApplying}
              className="outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-white bg-green-700 hover:bg-green-800 active:bg-green-900 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-green-500/50 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isApplying ? (
                <LuRefreshCw size={14} className="animate-spin" />
              ) : (
                <Save size={14} className="stroke-[2.5]" />
              )}
              <span>{isApplying ? "Đang lưu..." : "Áp dụng thay đổi"}</span>
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={handleAddNew}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-white bg-primary hover:bg-primary/90 active:bg-primary/95 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <FaPlus size={13} />
            <span>Thêm mới</span>
          </button>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="bg-white rounded-md border border-line p-8 text-center">
          <p className="text-xs text-gray-500">Đang tải...</p>
        </div>
      ) : localActivities.length === 0 ? (
        <div className="bg-white rounded-md border border-line p-8 text-center">
          <p className="text-xs text-gray-500">Chưa có activity nào. Hãy thêm mới để bắt đầu.</p>
        </div>
      ) : (
        <div className="bg-white rounded-md border border-line p-3 relative">
          {isApplying && (
            <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] flex flex-col items-center justify-center gap-2 z-20">
              <LuRefreshCw size={24} className="text-primary animate-spin" />
              <p className="text-xs text-gray-600 font-medium">
                Đang áp dụng thay đổi...
              </p>
            </div>
          )}
          <div className="bg-white rounded-md border border-line overflow-hidden">
            <div className="overflow-auto max-h-[600px] custom-scrollbar">
              <table className="w-full border-r border-line">
                <thead className="bg-slate-50 border-b border-line sticky top-0 z-10">
                  <tr>
                    <th className="w-[200px] px-2 py-1.5 text-left text-xs font-medium text-slate-600 whitespace-nowrap">
                      Trạng thái bắt đầu
                    </th>
                    <th className="w-[160px] px-2 py-1.5 text-left text-xs font-medium text-slate-600 whitespace-nowrap">
                      Action
                    </th>
                    <th className="w-[200px] px-2 py-1.5 text-left text-xs font-medium text-slate-600 whitespace-nowrap">
                      Trạng thái tiếp theo
                    </th>
                    <th className="w-[200px] px-2 py-1.5 text-left text-xs font-medium text-slate-600 whitespace-nowrap">
                      Lịch trình
                    </th>
                    <th className="w-[80px] px-2 py-1.5 text-center text-xs font-medium text-slate-600 whitespace-nowrap">
                      Cấu hình
                    </th>
                    <th className="w-[80px] px-2 py-1.5 text-center text-xs font-medium text-slate-600 whitespace-nowrap">
                      Hoạt động
                    </th>
                    <th className="w-[80px] px-2 py-1.5 text-left text-xs font-medium text-slate-600 whitespace-nowrap">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {localActivities.map((activity) => (
                    <ActivityRow
                      key={activity.id}
                      activity={activity}
                      statusOptions={statusOptions}
                      statusOptionsWithEmpty={statusOptionsWithEmpty}
                      actionOptions={actionOptions}
                      actions={actions}
                      dropdownButtonClass={dropdownButtonClass}
                      onFieldChange={handleFieldChange}
                      onDelete={handleDelete}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

interface ActivityRowProps {
  activity: LocalActivity
  statusOptions: StatusDropdownOption[]
  statusOptionsWithEmpty: StatusDropdownOption[]
  actionOptions: ActionDropdownOption[]
  actions: TelesalesTaskAction[]
  dropdownButtonClass: string
  onFieldChange: (id: string, field: keyof LocalActivity, value: any) => void
  onDelete: (id: string) => void
}

function ActivityRow({
  activity,
  statusOptions,
  statusOptionsWithEmpty,
  actionOptions,
  actions,
  dropdownButtonClass,
  onFieldChange,
  onDelete,
}: ActivityRowProps) {
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false)
  const isNew = activity.id.startsWith("new-")
  const selectedAction = activity.actionId ?? ""
  const scheduledActionsCount = activity.metadata?.scheduledActions?.length ?? 0

  const formatMinutesToReadable = (minutes: number): string => {
    if (minutes === 0) return "0 phút"

    const days = Math.floor(minutes / (24 * 60))
    const hours = Math.floor((minutes % (24 * 60)) / 60)
    const mins = minutes % 60

    const parts: string[] = []
    if (days > 0) parts.push(`${days} ngày`)
    if (hours > 0) parts.push(`${hours} giờ`)
    if (mins > 0) parts.push(`${mins} phút`)

    return parts.join(" ") || "0 phút"
  }

  const handleActionChange = (actionId: string) => {
    const matched = actions.find((item) => item.id === actionId) ?? null
    onFieldChange(activity.id, "actionId", actionId || null)
    onFieldChange(activity.id, "action", matched)
  }

  return (
    <>
      <tr className="border-b border-line hover:bg-slate-50">
        <td className="px-2 py-2 text-xs">
          <DefaultSelectDropdown
            options={statusOptionsWithEmpty}
            value={activity.fromStatusId ?? EMPTY_STATUS_OPTION.id}
            onChange={(status) =>
              onFieldChange(
                activity.id,
                "fromStatusId",
                status.id === EMPTY_STATUS_OPTION.id ? null : status.id,
              )
            }
            getLabel={(s) => s.label}
            getValue={(s) => s.id}
            placeholder="Chọn trạng thái..."
            className="w-full"
            buttonClassName={dropdownButtonClass}
            searchable={true}
            closeAfterSelect={true}
            usePortal={true}
            labelTextClassName="!text-[0.75rem]"
          />
        </td>
        <td className="px-2 py-2 text-xs">
          <DefaultSelectDropdown
            options={actionOptions}
            value={selectedAction}
            onChange={(opt) => handleActionChange(opt.id)}
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.id}
            placeholder="Chọn action..."
            className="w-full"
            buttonClassName={dropdownButtonClass}
            searchable={false}
            disabled={actionOptions.length === 0}
            closeAfterSelect={true}
            usePortal={true}
            labelTextClassName="!text-[0.75rem]"
          />
        </td>
        <td className="px-2 py-2 text-xs">
          <DefaultSelectDropdown
            options={statusOptions}
            value={activity.toStatusId}
            onChange={(status) =>
              onFieldChange(activity.id, "toStatusId", status.id)
            }
            getLabel={(s) => s.label}
            getValue={(s) => s.id}
            placeholder="Chọn trạng thái..."
            className="w-full"
            buttonClassName={dropdownButtonClass}
            searchable={true}
            closeAfterSelect={true}
            usePortal={true}
            labelTextClassName="!text-[0.75rem]"
          />
        </td>
        <td className="px-2 py-2 text-xs">
          {activity.metadata?.scheduledActions && activity.metadata.scheduledActions.length > 0 ? (
            <div className="space-y-1.5">
              {activity.metadata.scheduledActions.map((action) => {
                const targetStatus = statusOptions.find((status) => status.id === action.targetStatusId)
                const minutes = Math.floor(action.delayMs / 60000)
                const delayText = formatMinutesToReadable(minutes)

                return (
                  <div
                    key={action.id}
                    className="flex items-center gap-1.5 text-[0.7rem]"
                  >
                    <LuClock className="text-blue-600 flex-shrink-0" size={12} />
                    <span className="text-gray-700 font-medium">{delayText}</span>
                    <LuArrowRight className="text-gray-400 flex-shrink-0" size={12} />
                    <span className="text-gray-800 truncate">
                      {targetStatus?.label ?? "Chưa chọn trạng thái"}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : activity.metadata?.behavior?.type === "scheduler" ? (
            <span className="text-gray-400 italic text-[0.7rem]">Chưa có lịch trình</span>
          ) : (
            <span className="text-gray-400 italic text-[0.7rem]">-</span>
          )}
        </td>
        <td className="px-2 py-2 text-xs text-center flex items-center justify-center">
          <button
            onClick={() => setIsConfigModalOpen(true)}
            className="relative w-auto h-7 px-2 border border-gray-300 rounded hover:bg-gray-50 transition flex items-center justify-center"
            title="Cấu hình metadata"
          >
            <Settings size={16} />
            {scheduledActionsCount > 0 && (
              <span className="absolute -top-2 -right-1 flex items-center justify-center min-w-[16px] h-4 px-1 text-[10px] font-medium text-white bg-red-500 rounded-full">
                {scheduledActionsCount}
              </span>
            )}
          </button>
        </td>
        <td className="px-2 py-2 text-center text-xs">
          <input
            type="checkbox"
            className="h-3.5 w-3.5"
            checked={activity.isActive}
            onChange={(e) =>
              onFieldChange(activity.id, "isActive", e.target.checked)
            }
          />
        </td>
        <td className="px-2 py-2 text-xs">
          {isNew ? (
            <div className="text-xs text-gray-400 italic">Mới</div>
          ) : (
            <button
              onClick={() => onDelete(activity.id)}
              className="p-1 rounded hover:bg-red-100 transition"
              title="Xóa"
            >
              <X size={12} className="text-red-600" />
            </button>
          )}
        </td>
      </tr>

      {/* Config Modal */}
      <MetadataConfigModal
        activity={activity}
        statusOptions={statusOptions}
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        onSave={(metadata) => {
          onFieldChange(activity.id, "metadata", metadata)
          setIsConfigModalOpen(false)
        }}
      />
    </>
  )
}

interface MetadataConfigModalProps {
  activity: LocalActivity
  statusOptions: StatusDropdownOption[]
  isOpen: boolean
  onClose: () => void
  onSave: (metadata: TelesalesTaskActivityMetadata) => void
}

function MetadataConfigModal({
  activity,
  statusOptions,
  isOpen,
  onClose,
  onSave,
}: MetadataConfigModalProps) {
  const [metadata, setMetadata] = useState<TelesalesTaskActivityMetadata>(
    activity.metadata ?? null,
  )
  const [scheduledActions, setScheduledActions] = useState(
    metadata?.scheduledActions ?? [],
  )

  const dropdownButtonClass =
    "w-full h-7 px-2 text-xs border border-gray-300 rounded flex items-center justify-between bg-white"

  useEffect(() => {
    if (isOpen) {
      setMetadata(activity.metadata ?? null)
      setScheduledActions(activity.metadata?.scheduledActions ?? [])
    }
  }, [isOpen, activity.metadata])

  const handleBehaviorChange = (behaviorId: string) => {
    if (behaviorId === "__none__") {
      setMetadata((prev) => {
        if (!prev) {
          return null
        }
        const next = { ...prev }
        delete next.behavior
        return normalizeMetadata(next)
      })
      return
    }

    setMetadata((prev) => {
      const next = { ...(prev ?? {}) }
      next.behavior = {
        type: behaviorId as "complete" | "scheduler",
      }
      return next
    })
  }

  const handleAddScheduledAction = () => {
    const newAction = {
      id: `action-${Date.now()}`,
      delayMs: 3600000, // 1 giờ mặc định
      targetStatusId: statusOptions[0]?.id || "",
      conditions: {
        requireStatusUnchanged: true,
      },
      isActive: true,
    }
    setScheduledActions([...scheduledActions, newAction])
  }

  const handleRemoveScheduledAction = (id: string) => {
    setScheduledActions(scheduledActions.filter((a) => a.id !== id))
  }

  const handleUpdateScheduledAction = (
    id: string,
    field: string,
    value: any,
  ) => {
    setScheduledActions(
      scheduledActions.map((a) =>
        a.id === id ? { ...a, [field]: value } : a,
      ),
    )
  }

  const handleSave = () => {
    const next: TelesalesTaskActivityMetadata = {
      ...(metadata ?? {}),
      scheduledActions: scheduledActions.length > 0 ? scheduledActions : undefined,
    }
    onSave(normalizeMetadata(next))
  }

  const formatMinutesToReadable = (minutes: number): string => {
    if (minutes === 0) return "0 phút"

    const days = Math.floor(minutes / (24 * 60))
    const hours = Math.floor((minutes % (24 * 60)) / 60)
    const mins = minutes % 60

    const parts: string[] = []
    if (days > 0) parts.push(`${days} ngày`)
    if (hours > 0) parts.push(`${hours} giờ`)
    if (mins > 0) parts.push(`${mins} phút`)

    return parts.join(" ") || "0 phút"
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Cấu hình metadata - Hành động tự động"
    >
      <div className="p-4 max-h-[80vh] w-[50vw] overflow-y-auto">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 mb-1 block">
              Hành vi của activity
            </label>
            <DefaultSelectDropdown
              options={BEHAVIOR_OPTIONS}
              value={metadata?.behavior?.type ?? "__none__"}
              onChange={(opt) => handleBehaviorChange(opt.id)}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.id}
              placeholder="Chọn hành vi..."
              className="w-full"
              buttonClassName={dropdownButtonClass}
              searchable={false}
              closeAfterSelect={true}
              usePortal={true}
            />
          </div>

          {/* Scheduled Actions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">
                Hành động tự động (Scheduled Actions)
              </label>
              <button
                type="button"
                onClick={handleAddScheduledAction}
                className="px-2 py-1 text-xs bg-primary text-white rounded hover:bg-primary/90"
              >
                + Thêm hành động
              </button>
            </div>

            {scheduledActions.length === 0 ? (
              <div className="text-xs text-gray-400 italic p-2 border border-dashed rounded">
                Chưa có hành động tự động nào
              </div>
            ) : (
              <div className="space-y-3">
                {scheduledActions.map((action, idx) => (
                  <div
                    key={action.id}
                    className="p-3 border border-gray-200 rounded bg-gray-50 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-gray-700">
                        Hành động #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveScheduledAction(action.id)}
                        className="p-1 hover:bg-red-100 rounded"
                      >
                        <X size={14} className="text-red-600" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-xs text-gray-600 mb-1 block">
                          Thời gian delay (phút)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={Math.floor(action.delayMs / 60000)}
                          onChange={(e) => {
                            const inputValue = e.target.value
                            // Nếu input rỗng, không cập nhật (giữ nguyên giá trị cũ)
                            if (inputValue === "") return

                            const minutes = parseInt(inputValue, 10)
                            // Chuyển đổi phút thành milliseconds để lưu vào database
                            if (!isNaN(minutes) && minutes >= 0) {
                              const ms = minutes * 60000
                              handleUpdateScheduledAction(
                                action.id,
                                "delayMs",
                                ms,
                              )
                            }
                          }}
                          placeholder="Nhập số phút"
                          className="w-full h-7 px-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <p className="text-xs text-gray-500 mt-1 font-medium">
                          {/* Chuyển đổi milliseconds từ database thành phút để hiển thị */}
                          {formatMinutesToReadable(Math.floor(action.delayMs / 60000))}
                        </p>
                      </div>

                      <div>
                        <label className="text-xs text-gray-600 mb-1 block">
                          Trạng thái mục tiêu
                        </label>
                        <DefaultSelectDropdown
                          options={statusOptions}
                          value={action.targetStatusId}
                          onChange={(status) =>
                            handleUpdateScheduledAction(
                              action.id,
                              "targetStatusId",
                              status.id,
                            )
                          }
                          getLabel={(s) => s.label}
                          getValue={(s) => s.id}
                          placeholder="Chọn trạng thái..."
                          className="w-full"
                          buttonClassName={dropdownButtonClass}
                          searchable={true}
                          closeAfterSelect={true}
                          usePortal={true}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <label className="flex items-center gap-1.5 text-xs text-gray-600">
                        <input
                          type="checkbox"
                          className="h-3.5 w-3.5"
                          checked={action.conditions?.requireStatusUnchanged ?? true}
                          onChange={(e) =>
                            handleUpdateScheduledAction(action.id, "conditions", {
                              ...action.conditions,
                              requireStatusUnchanged: e.target.checked,
                            })
                          }
                        />
                        Chỉ thực hiện nếu trạng thái không đổi
                      </label>

                      <label className="flex items-center gap-1.5 text-xs text-gray-600">
                        <input
                          type="checkbox"
                          className="h-3.5 w-3.5"
                          checked={action.isActive !== false}
                          onChange={(e) =>
                            handleUpdateScheduledAction(
                              action.id,
                              "isActive",
                              e.target.checked,
                            )
                          }
                        />
                        Kích hoạt
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs border border-gray-300 rounded hover:bg-gray-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-3 py-1.5 text-xs bg-primary text-white rounded hover:bg-primary/90"
          >
            Lưu
          </button>
        </div>
      </div>
    </Modal>
  )
}

