"use client"

import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { TelesalesTaskStatus } from "@/features/telesales/types"
import PortalSelectDropdown from "@/components/common/form/dropdown/PortalSelectDropdown"
import {
  getTelesalesTaskActivities,
  bulkUpdateTelesalesTaskActivities,
  createTelesalesTaskActivity,
  deleteTelesalesTaskActivity,
} from "@/features/telesales/services/telesales-task-activity.service"
import { getAllTelesalesTaskStatuses } from "@/features/telesales/services/telesales-task-status.service"
import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
  LuAlignJustify as AlignJustify,
  LuX as X,
  LuSave as Save,
} from "react-icons/lu"
import { useCallback, useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { TELESALES_TASK_ACTIVITY_KEY, TELESALES_TASK_STATUS_KEY } from "@/lib/constants/query-key"

type LocalActivity = {
  id: string
  fromStatusId: string
  toStatusId: string
  label?: string | null
  action?: string | null
  orderIndex: number
  isActive: boolean
  metadata?: Record<string, any> | null
  fromStatus?: TelesalesTaskStatus
  toStatus?: TelesalesTaskStatus
}

export default function TaskActivityTab() {
  const { setMessage } = useMessageToastStore()
  const [localActivities, setLocalActivities] = useState<LocalActivity[]>([])
  const [hasChanges, setHasChanges] = useState(false)

  // Load activities
  const {
    data: activities,
    isLoading: loadingActivities,
    refetch: refetchActivities,
  } = useQuery({
    queryKey: [TELESALES_TASK_ACTIVITY_KEY],
    queryFn: getTelesalesTaskActivities,
  })

  // Load all statuses for dropdown
  const {
    data: statuses = [],
    isLoading: loadingStatuses,
  } = useQuery({
    queryKey: [TELESALES_TASK_STATUS_KEY, "all"],
    queryFn: () => getAllTelesalesTaskStatuses(),
  })

  // Sync local activities with server data
  useEffect(() => {
    if (activities) {
      const mapped = activities.map((a) => ({
        id: a.id,
        fromStatusId: a.fromStatusId,
        toStatusId: a.toStatusId,
        label: a.label,
        action: a.action,
        orderIndex: a.orderIndex,
        isActive: a.isActive,
        metadata: a.metadata,
        fromStatus: a.fromStatus,
        toStatus: a.toStatus,
      }))
      // Sort by orderIndex
      mapped.sort((a, b) => a.orderIndex - b.orderIndex)
      setLocalActivities(mapped)
      setHasChanges(false)
    }
  }, [activities])

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor),
  )

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      setLocalActivities((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id)
        const newIndex = items.findIndex((item) => item.id === over.id)
        const newItems = arrayMove(items, oldIndex, newIndex)
        // Update orderIndex
        return newItems.map((item, index) => ({
          ...item,
          orderIndex: index,
        }))
      })
      setHasChanges(true)
    }
  }, [])

  const handleFieldChange = useCallback(
    (id: string, field: keyof LocalActivity, value: any) => {
      setLocalActivities((prev) =>
        prev.map((item) => {
          if (item.id === id) {
            return { ...item, [field]: value }
          }
          return item
        }),
      )
      setHasChanges(true)
    },
    [],
  )

  const handleApplyChanges = useCallback(async () => {
    try {
      // Tách activities mới và activities đã tồn tại
      const newActivities = localActivities.filter((a) => a.id.startsWith("new-"))
      const existingActivities = localActivities.filter((a) => !a.id.startsWith("new-"))

      // Tạo activities mới
      for (const activity of newActivities) {
        await createTelesalesTaskActivity({
          fromStatusId: activity.fromStatusId,
          toStatusId: activity.toStatusId,
          label: activity.label || undefined,
          action: activity.action || undefined,
          orderIndex: activity.orderIndex,
          isActive: activity.isActive,
          metadata: activity.metadata || undefined,
        })
      }

      // Cập nhật activities đã tồn tại
      if (existingActivities.length > 0) {
        const updates = existingActivities.map((activity) => ({
          id: activity.id,
          fromStatusId: activity.fromStatusId,
          toStatusId: activity.toStatusId,
          label: activity.label || undefined,
          action: activity.action || undefined,
          orderIndex: activity.orderIndex,
          isActive: activity.isActive,
          metadata: activity.metadata || undefined,
        }))
        await bulkUpdateTelesalesTaskActivities(updates)
      }

      setMessage([
        {
          content: "[Cập nhật workflow] Quy trình đã được cập nhật thành công.",
          type: "success",
        },
      ])
      setHasChanges(false)
      refetchActivities()
    } catch (err: any) {
      setMessage([
        {
          content: `[Cập nhật workflow] ${err?.message || "Cập nhật thất bại"}`,
          type: "error",
        },
      ])
    }
  }, [localActivities, refetchActivities, setMessage])

  const handleAddNew = useCallback(() => {
    if (statuses.length === 0) {
      setMessage([
        {
          content: "[Thêm activity] Vui lòng tạo ít nhất một trạng thái trước.",
          type: "warning",
        },
      ])
      return
    }

    const newActivity: LocalActivity = {
      id: `new-${Date.now()}`,
      fromStatusId: statuses[0].id,
      toStatusId: statuses.length > 1 ? statuses[1].id : statuses[0].id,
      label: "",
      action: "",
      orderIndex: localActivities.length,
      isActive: true,
      metadata: null,
    }
    setLocalActivities((prev) => [...prev, newActivity])
    setHasChanges(true)
  }, [statuses, localActivities.length, setMessage])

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
          setMessage([
            {
              content: "[Xóa activity] Activity đã được xóa thành công.",
              type: "success",
            },
          ])
          refetchActivities()
        } catch (err: any) {
          setMessage([
            {
              content: `[Xóa activity] ${err?.message || "Xóa thất bại"}`,
              type: "error",
            },
          ])
        }
      }
    },
    [refetchActivities, setMessage],
  )

  const isLoading = loadingActivities || loadingStatuses

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-base font-bold text-slate-800">Cấu hình quy trình</h1>
          <p className="text-[0.8rem] text-slate-500 mt-1">
            Cấu hình các trạng thái có thể chuyển đổi trong workflow
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <button
              onClick={handleApplyChanges}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md transition"
            >
              <Save size={16} />
              <span>Áp dụng thay đổi</span>
            </button>
          )}
          <button
            onClick={handleAddNew}
            className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 rounded-md transition"
          >
            <span>Thêm mới</span>
          </button>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="bg-white rounded-lg border border-line p-8 text-center">
          <p className="text-gray-500">Đang tải...</p>
        </div>
      ) : localActivities.length === 0 ? (
        <div className="bg-white rounded-lg border border-line p-8 text-center">
          <p className="text-gray-500">Chưa có activity nào. Hãy thêm mới để bắt đầu.</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-line overflow-hidden">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-line">
                  <tr>
                    <th className="w-[50px] px-3 py-2 text-left text-xs font-medium text-slate-600">
                      #
                    </th>
                    <th className="w-[200px] px-3 py-2 text-left text-xs font-medium text-slate-600">
                      Trạng thái bắt đầu
                    </th>
                    <th className="w-[200px] px-3 py-2 text-left text-xs font-medium text-slate-600">
                      Trạng thái tiếp theo
                    </th>
                    <th className="w-[200px] px-3 py-2 text-left text-xs font-medium text-slate-600">
                      Nhãn
                    </th>
                    <th className="w-[150px] px-3 py-2 text-left text-xs font-medium text-slate-600">
                      Action
                    </th>
                    <th className="w-[120px] px-3 py-2 text-left text-xs font-medium text-slate-600">
                      Trạng thái
                    </th>
                    <th className="w-[100px] px-3 py-2 text-left text-xs font-medium text-slate-600">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <SortableContext
                  items={localActivities.map((a) => a.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <tbody>
                    {localActivities.map((activity, index) => (
                      <SortableActivityRow
                        key={activity.id}
                        activity={activity}
                        index={index}
                        statuses={statuses}
                        onFieldChange={handleFieldChange}
                        onDelete={handleDelete}
                      />
                    ))}
                  </tbody>
                </SortableContext>
              </table>
            </div>
          </DndContext>
        </div>
      )}
    </div>
  )
}

interface SortableActivityRowProps {
  activity: LocalActivity
  index: number
  statuses: TelesalesTaskStatus[]
  onFieldChange: (id: string, field: keyof LocalActivity, value: any) => void
  onDelete: (id: string) => void
}

function SortableActivityRow({
  activity,
  index,
  statuses,
  onFieldChange,
  onDelete,
}: SortableActivityRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: activity.id })

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  }

  const isNew = activity.id.startsWith("new-")

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={`border-b border-line hover:bg-slate-50 ${isDragging ? "bg-slate-100" : ""}`}
    >
      <td className="px-3 py-3">
        <div
          {...attributes}
          {...listeners}
          className="flex items-center gap-2 cursor-grab active:cursor-grabbing"
        >
          <AlignJustify size={14} className="text-slate-400" />
          <span className="text-xs text-slate-500">{index + 1}</span>
        </div>
      </td>
      <td className="px-3 py-3">
        <PortalSelectDropdown
          options={statuses}
          value={activity.fromStatusId}
          onChange={(status) => onFieldChange(activity.id, "fromStatusId", status.id)}
          getLabel={(s) => s.label}
          getValue={(s) => s.id}
          placeholder="Chọn trạng thái..."
          className="w-full"
          buttonClassName="w-full text-sm"
          searchable={true}
          closeAfterSelect={true}
          usePortal={true}
        />
      </td>
      <td className="px-3 py-3">
        <PortalSelectDropdown
          options={statuses}
          value={activity.toStatusId}
          onChange={(status) => onFieldChange(activity.id, "toStatusId", status.id)}
          getLabel={(s) => s.label}
          getValue={(s) => s.id}
          placeholder="Chọn trạng thái..."
          className="w-full"
          buttonClassName="w-full text-sm"
          searchable={true}
          closeAfterSelect={true}
          usePortal={true}
        />
      </td>
      <td className="px-3 py-3">
        <input
          type="text"
          value={activity.label || ""}
          onChange={(e) => onFieldChange(activity.id, "label", e.target.value)}
          placeholder="Nhãn (tùy chọn)"
          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </td>
      <td className="px-3 py-3">
        <input
          type="text"
          value={activity.action || ""}
          onChange={(e) => onFieldChange(activity.id, "action", e.target.value)}
          placeholder="Action (VD: call, close)"
          className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </td>
      <td className="px-3 py-3">
        <PortalSelectDropdown
          options={[
            { id: "true", label: "Kích hoạt" },
            { id: "false", label: "Tắt" },
          ]}
          value={activity.isActive ? "true" : "false"}
          onChange={(opt) => onFieldChange(activity.id, "isActive", opt.id === "true")}
          getLabel={(opt) => opt.label}
          getValue={(opt) => opt.id}
          placeholder="Chọn..."
          className="w-full"
          buttonClassName="w-full text-sm"
          searchable={false}
          closeAfterSelect={true}
          usePortal={true}
        />
      </td>
      <td className="px-3 py-3">
        {isNew ? (
          <div className="text-xs text-gray-400 italic">Mới</div>
        ) : (
          <button
            onClick={() => onDelete(activity.id)}
            className="p-1.5 rounded hover:bg-red-100 transition"
            title="Xóa"
          >
            <X size={14} className="text-red-600" />
          </button>
        )}
      </td>
    </tr>
  )
}

