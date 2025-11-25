"use client"

import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import Checkbox from "@/components/common/form/Checkbox"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { getTelesalesTaskActions } from "@/features/telesales/services/telesales-task-action.service"
import {
  createTelesalesTaskActivity,
  deleteTelesalesTaskActivity,
  getTelesalesTaskActivities,
  updateTelesalesTaskActivity,
} from "@/features/telesales/services/telesales-task-activity.service"
import { getAllTelesalesTaskStatuses } from "@/features/telesales/services/telesales-task-status.service"
import { TelesalesTaskAction, TelesalesTaskActivityMetadata, TelesalesTaskStatus } from "@/features/telesales/types"
import { TELESALES_TASK_ACTION_KEY, TELESALES_TASK_ACTIVITY_KEY, TELESALES_TASK_STATUS_KEY } from "@/lib/constants/query-key"
import { queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useTablePagination } from "@/hooks/useTablePagination"
import { FaPlus } from "react-icons/fa"
import {
  LuArrowRight,
  LuClock,
  LuRefreshCw,
  LuSave as Save,
  LuSettings as Settings,
  LuX as X,
} from "react-icons/lu"
import { FaRegTrashCan } from "react-icons/fa6";
import SingleIconButton from "@/components/common/button/SingleIconButton"
import { FaRegTrashAlt } from "react-icons/fa";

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


const normalizeMetadata = (
  metadata?: TelesalesTaskActivityMetadata,
): TelesalesTaskActivityMetadata => {
  if (!metadata) {
    return null
  }

  const next: TelesalesTaskActivityMetadata = {}

  if (metadata.allowedGroupTypes && metadata.allowedGroupTypes.length > 0) {
    next.allowedGroupTypes = metadata.allowedGroupTypes
  }

  if (metadata.isCompleteAction) {
    next.isCompleteAction = true
  }

  if (metadata.scheduledActions && metadata.scheduledActions.length > 0) {
    const sanitized = metadata.scheduledActions
      .filter((action) => Boolean(action.id))
      .map((action) => ({
        id: action.id,
        delayMs: action.delayMs ?? 0,
        targetStatusId: action.targetStatusId ?? "",
        conditions: action.conditions,
        isActive: action.isActive,
      }))
      .filter((action) => action.targetStatusId)

    if (sanitized.length > 0) {
      next.scheduledActions = sanitized
    }
  }

  if (!next.isCompleteAction && !next.allowedGroupTypes && !next.scheduledActions) {
    return null
  }

  return next
}

export default function TaskActivityTab() {
  const { page, setPage, limit, setLimit } = useTablePagination(1, 50)
  const [localActivities, setLocalActivities] = useState<LocalActivity[]>([])
  const [dirtyActivityIds, setDirtyActivityIds] = useState<Set<string>>(new Set())
  const [savingActivityIds, setSavingActivityIds] = useState<Set<string>>(new Set())
  const [deletingActivityIds, setDeletingActivityIds] = useState<Set<string>>(new Set())
  const [configActivityId, setConfigActivityId] = useState<string | null>(null)
  const configActivity = useMemo(
    () => localActivities.find((activity) => activity.id === configActivityId) ?? null,
    [configActivityId, localActivities],
  )

  const handleOpenConfigModal = useCallback((activityId: string) => {
    setConfigActivityId(activityId)
  }, [])

  const handleCloseConfigModal = useCallback(() => {
    setConfigActivityId(null)
  }, [])

  const activityQueryParams = useMemo(
    () => ({
      page,
      limit,
    }),
    [page, limit],
  )

  // Load activities
  const {
    data: activitiesPagination,
    isLoading: loadingActivities,
    isFetching: fetchingActivities,
    refetch: refetchActivities,
  } = useQuery({
    queryKey: [TELESALES_TASK_ACTIVITY_KEY, activityQueryParams],
    queryFn: () => getTelesalesTaskActivities(activityQueryParams),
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
    if (!activitiesPagination) {
      return
    }

    setLocalActivities((prev) => {
      const newRows = prev.filter((item) => item.id.startsWith("new-"))
      const dirtyMap = new Map(
        prev
          .filter(
            (item) => dirtyActivityIds.has(item.id) && !item.id.startsWith("new-"),
          )
          .map((item) => [item.id, item]),
      )

      const mapped = (activitiesPagination.data ?? []).map((a) => {
        const normalized: LocalActivity = {
          id: a.id,
          fromStatusId: a.fromStatusId ?? null,
          toStatusId: a.toStatusId,
          actionId: a.actionId ?? null,
          action: a.action,
          isActive: a.isActive,
          metadata: a.metadata ?? null,
          fromStatus: a.fromStatus,
          toStatus: a.toStatus,
        }
        return dirtyMap.get(a.id) ?? normalized
      })

      return [...newRows, ...mapped]
    })
  }, [activitiesPagination, dirtyActivityIds])

  // Clean dirty ids that are no longer visible
  useEffect(() => {
    if (!activitiesPagination) {
      return
    }
    setDirtyActivityIds((prev) => {
      const next = new Set<string>()
      prev.forEach((id) => {
        if (id.startsWith("new-")) {
          next.add(id)
          return
        }
        if ((activitiesPagination.data ?? []).some((activity) => activity.id === id)) {
          next.add(id)
        }
      })
      if (next.size === prev.size && Array.from(next).every((id) => prev.has(id))) {
        return prev
      }
      return next
    })
  }, [activitiesPagination])

  const markActivityDirty = useCallback((id: string) => {
    setDirtyActivityIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }, [])

  const clearActivityDirty = useCallback((id: string) => {
    setDirtyActivityIds((prev) => {
      if (!prev.has(id)) {
        return prev
      }
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }, [])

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
      markActivityDirty(id)
    },
    [markActivityDirty],
  )

  const handleActionChange = useCallback(
    (activityId: string, actionId: string) => {
      const matched = actions.find((item) => item.id === actionId) ?? null
      handleFieldChange(activityId, "actionId", actionId || null)
      handleFieldChange(activityId, "action", matched)
    },
    [actions, handleFieldChange],
  )

  const renderScheduledActions = useCallback(
    (activity: LocalActivity) => {
      if (!activity.metadata?.scheduledActions || activity.metadata.scheduledActions.length === 0) {
        return <span className="text-gray-400 italic text-[0.7rem]">Chưa có lịch trình</span>
      }

      return (
        <div className="space-y-1.5">
          {activity.metadata.scheduledActions.map((action) => {
            const targetStatus = statusOptions.find((status) => status.id === action.targetStatusId)
            const minutes = Math.floor((action.delayMs ?? 0) / 60000)
            const delayText = formatMinutesToReadable(minutes)

            return (
              <div key={action.id} className="flex items-center gap-1.5 text-[0.7rem]">
                <LuClock className="text-blue-600 flex-shrink-0" size={12} />
                <span className="text-gray-700 font-medium min-w-max">{delayText}</span>
                <LuArrowRight className="text-gray-400 flex-shrink-0" size={12} />
                <span className="text-gray-800 truncate">
                  {targetStatus?.label ?? "Chưa chọn trạng thái"}
                </span>
              </div>
            )
          })}
        </div>
      )
    },
    [statusOptions],
  )

  const handleSaveActivity = useCallback(
    async (activityId: string) => {
      const target = localActivities.find((item) => item.id === activityId)
      if (!target) {
        return
      }
      if (!target.actionId) {
        showToast({
          title: "Lưu activity",
          content: "Vui lòng chọn action trước khi lưu.",
          status: "failed",
          type: "WARNING",
        })
        return
      }

      setSavingActivityIds((prev) => {
        const next = new Set(prev)
        next.add(activityId)
        return next
      })

      try {
        const metadata = normalizeMetadata(target.metadata)
        const payload = {
          fromStatusId: target.fromStatusId ?? null,
          toStatusId: target.toStatusId,
          actionId: target.actionId,
          isActive: target.isActive,
          metadata,
        }

        if (activityId.startsWith("new-")) {
          await createTelesalesTaskActivity(payload)
          setLocalActivities((prev) => prev.filter((item) => item.id !== activityId))
        } else {
          await updateTelesalesTaskActivity(activityId, payload)
        }

        showToast({
          title: "Lưu activity",
          content: "Activity đã được lưu thành công.",
          status: "success",
        })

        clearActivityDirty(activityId)
        await refetchActivities()
      } catch (err: any) {
        showToast({
          title: "Lưu activity",
          content: err?.message || "Lưu thất bại",
          status: "failed",
          type: "ERROR",
        })
      } finally {
        setSavingActivityIds((prev) => {
          const next = new Set(prev)
          next.delete(activityId)
          return next
        })
      }
    },
    [clearActivityDirty, localActivities, refetchActivities],
  )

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
    setDirtyActivityIds((prev) => {
      const next = new Set(prev)
      next.add(newActivity.id)
      return next
    })
  }, [actions, statuses])

  const handleDelete = useCallback(
    async (id: string) => {
      const isNew = id.startsWith("new-")

      if (!isNew && !confirm("Bạn có chắc chắn muốn xóa activity này?")) {
        return
      }

      if (isNew) {
        setLocalActivities((prev) => prev.filter((item) => item.id !== id))
        setDirtyActivityIds((prev) => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
        return
      }

      setDeletingActivityIds((prev) => {
        const next = new Set(prev)
        next.add(id)
        return next
      })

      try {
        await deleteTelesalesTaskActivity(id)
        showToast({
          title: "Xóa activity",
          content: "Activity đã được xóa thành công.",
          status: "success",
        })
        clearActivityDirty(id)
        await refetchActivities()
      } catch (err: any) {
        showToast({
          title: "Xóa activity",
          content: err?.message || "Xóa thất bại",
          status: "failed",
          type: "ERROR",
        })
      } finally {
        setDeletingActivityIds((prev) => {
          const next = new Set(prev)
          next.delete(id)
          return next
        })
      }
    },
    [clearActivityDirty, refetchActivities],
  )

  const activityLoading = loadingActivities || fetchingActivities
  const isLoading = activityLoading || loadingStatuses || loadingActions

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

  const activityColumns = useMemo<DataColumn<LocalActivity>[]>(() => {
    return [
      {
        key: "fromStatus",
        label: "Trạng thái bắt đầu",
        className: "min-w-[200px]",
        render: (_value, activity) => (
          <DefaultSelectDropdown
            options={statusOptionsWithEmpty}
            value={activity.fromStatusId ?? EMPTY_STATUS_OPTION.id}
            onChange={(status) =>
              handleFieldChange(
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
            searchable
            closeAfterSelect
            usePortal
            labelTextClassName="!text-[0.75rem]"
          />
        ),
      },
      {
        key: "action",
        label: "Action",
        className: "min-w-[160px]",
        render: (_value, activity) => (
          <DefaultSelectDropdown
            options={actionOptions}
            value={activity.actionId ?? ""}
            onChange={(opt) => handleActionChange(activity.id, opt.id)}
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.id}
            placeholder="Chọn action..."
            className="w-full"
            buttonClassName={dropdownButtonClass}
            searchable={false}
            disabled={actionOptions.length === 0}
            closeAfterSelect
            usePortal
            labelTextClassName="!text-[0.75rem]"
          />
        ),
      },
      {
        key: "toStatus",
        label: "Trạng thái tiếp theo",
        className: "min-w-[200px]",
        render: (_value, activity) => (
          <DefaultSelectDropdown
            options={statusOptions}
            value={activity.toStatusId}
            onChange={(status) => handleFieldChange(activity.id, "toStatusId", status.id)}
            getLabel={(s) => s.label}
            getValue={(s) => s.id}
            placeholder="Chọn trạng thái..."
            className="w-full"
            buttonClassName={dropdownButtonClass}
            searchable
            closeAfterSelect
            usePortal
            labelTextClassName="!text-[0.75rem]"
          />
        ),
      },
      {
        key: "schedule",
        label: "Lịch trình",
        className: "min-w-[220px]",
        render: (_value, activity) => renderScheduledActions(activity),
      },
      {
        key: "completeAction",
        label: "Hoàn tất",
        className: "w-[120px] text-center",
        render: (_value, activity) => (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={activity.metadata?.isCompleteAction ?? false}
              onChange={(checked) => {
                const baseMetadata = activity.metadata ?? {}
                const nextMetadata = { ...baseMetadata }
                if (checked) {
                  nextMetadata.isCompleteAction = true
                } else {
                  delete nextMetadata.isCompleteAction
                }
                handleFieldChange(activity.id, "metadata", nextMetadata)
              }}
              size="sm"
              color="green"
            />
          </div>
        ),
      },
      {
        key: "config",
        label: "Cấu hình",
        className: "w-[100px] text-center ",
        render: (_value, activity) => (
          <div className="flex items-center justify-center">
            <button
              onClick={() => handleOpenConfigModal(activity.id)}
              className="relative w-auto h-7 px-2 border border-gray-300 rounded hover:bg-gray-50 transition flex items-center justify-center"
              title="Cấu hình metadata"
            >
              <Settings size={15} />
            </button>
          </div>
        ),
      },
      {
        key: "active",
        label: "Hoạt động",
        className: "w-[100px] text-center",
        render: (_value, activity) => (
          <div className="flex items-center justify-center">
            <Checkbox
              checked={activity.isActive}
              onChange={(checked) => handleFieldChange(activity.id, "isActive", checked)}
              size="sm"
              color="green"
            />
          </div>
        ),
      },
      {
        key: "actions",
        label: "Hành động",
        className: "w-[160px]",
        render: (_value, activity) => {
          const isDirty = dirtyActivityIds.has(activity.id)
          const isSaving = savingActivityIds.has(activity.id)
          const isDeleting = deletingActivityIds.has(activity.id)

          return (
            <div className="flex items-center gap-1.5">
              <SingleIconButton
                variant="primary"
                icon={<Save size={15} />}
                title="Lưu activity"
                disabled={!isDirty || isSaving || isDeleting}
                onClick={() => handleSaveActivity(activity.id)}
              />
              <SingleIconButton
                variant="danger"
                icon={<FaRegTrashAlt size={15} />}
                title="Xóa activity"
                disabled={isSaving || isDeleting}
                onClick={() => handleDelete(activity.id)}
              />
            </div>
          )
        },
      },
    ]
  }, [
    actionOptions,
    deletingActivityIds,
    dirtyActivityIds,
    dropdownButtonClass,
    handleActionChange,
    handleDelete,
    handleFieldChange,
    handleOpenConfigModal,
    handleSaveActivity,
    renderScheduledActions,
    savingActivityIds,
    statusOptions,
    statusOptionsWithEmpty,
  ])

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

      <div className="bg-white rounded-md border border-line p-3 relative">
        <DataTable
          data={localActivities}
          columns={activityColumns}
          loading={isLoading}
          page={page}
          limit={limit}
          setLimit={setLimit}
          totalItems={Math.max(activitiesPagination?.total ?? 0, localActivities.length)}
          onPageChange={setPage}
          size="compact"
          emptyMessage="Chưa có activity nào. Hãy thêm mới để bắt đầu."
          getRowClassName={(activity) =>
            dirtyActivityIds.has(activity.id) ? "bg-red-50 hover:bg-red-100" : ""
          }
        />
      </div>
      <MetadataConfigModal
        activity={configActivity}
        statusOptions={statusOptions}
        isOpen={!!configActivity}
        onClose={handleCloseConfigModal}
        onSave={(metadata) => {
          if (!configActivity) return
          handleFieldChange(configActivity.id, "metadata", metadata)
          handleCloseConfigModal()
        }}
      />
    </div>
  )
}

interface MetadataConfigModalProps {
  activity: LocalActivity | null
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
  const safeActivity = activity ?? ({} as LocalActivity)
  const [metadata, setMetadata] = useState<TelesalesTaskActivityMetadata>(
    safeActivity.metadata ?? null,
  )
  const [scheduledActions, setScheduledActions] = useState(
    safeActivity.metadata?.scheduledActions ?? [],
  )

  const dropdownButtonClass =
    "w-full h-7 px-2 text-xs border border-gray-300 rounded flex items-center justify-between bg-white"

  useEffect(() => {
    if (isOpen && activity) {
      setMetadata(activity.metadata ?? null)
      setScheduledActions(activity.metadata?.scheduledActions ?? [])
    }
  }, [isOpen, activity])

  if (!activity) {
    return null
  }

  const handleToggleCompleteAction = (checked: boolean) => {
    setMetadata((prev) => {
      const next = { ...(prev ?? {}) }
      if (checked) {
        next.isCompleteAction = true
      } else {
        delete next.isCompleteAction
      }
      if (
        !next.isCompleteAction &&
        !next.allowedGroupTypes?.length &&
        !(next as TelesalesTaskActivityMetadata)?.scheduledActions?.length
      ) {
        return null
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
      <div className="p-4 h-[60vh] w-[50vw] overflow-y-auto">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded border border-gray-200 bg-gray-50 p-3">
            <div>
              <p className="text-sm font-medium text-gray-800">
                Hoàn tất task sau khi chuyển trạng thái
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Khi bật, task sẽ được đánh dấu hoàn tất. Scheduler vẫn có thể tạo task mới dựa trên cấu hình bên dưới.
              </p>
            </div>
            <Checkbox
              checked={metadata?.isCompleteAction ?? false}
              onChange={handleToggleCompleteAction}
              size="md"
              color="green"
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
                className="px-3 py-2 text-xs bg-primary text-white rounded hover:bg-primary/90"
              >
                Thêm hành động
              </button>
            </div>

            {scheduledActions.length === 0 ? (
              <div className="text-xs text-gray-400 italic p-4 border border-dashed rounded">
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
                        <Checkbox
                          checked={action.conditions?.requireStatusUnchanged ?? true}
                          onChange={(checked) =>
                            handleUpdateScheduledAction(action.id, "conditions", {
                              ...action.conditions,
                              requireStatusUnchanged: checked,
                            })
                          }
                          size="sm"
                          color="green"
                        />
                        Chỉ thực hiện nếu trạng thái không đổi
                      </label>

                      <label className="flex items-center gap-1.5 text-xs text-gray-600">
                        <Checkbox
                          checked={action.isActive !== false}
                          onChange={(checked) =>
                            handleUpdateScheduledAction(action.id, "isActive", checked)
                          }
                          size="sm"
                          color="green"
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

      </div>
      <div className="flex items-center justify-end gap-2 p-4 border-t border-line">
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
          Áp dụng cấu hình
        </button>
      </div>
    </Modal>
  )
}

