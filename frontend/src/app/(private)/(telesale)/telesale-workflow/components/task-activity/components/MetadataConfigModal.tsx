"use client"

import { useEffect, useState } from "react"
import Modal from "@/components/common/modal/Modal"
import Checkbox from "@/components/common/form/Checkbox"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type {
  TelesalesTaskActivityMetadata,
  ScheduledAction,
  TimeBasedScheduledAction,
  OrderStatusBasedScheduledAction,
} from "@/features/telesales/types"
import { OrderStatus } from "@/lib/shared/enums/order.enums"
import { LuX as X } from "react-icons/lu"

type LocalActivity = {
  id: string
  fromStatusId: string | null
  toStatusId: string
  actionId: string | null
  isActive: boolean
  metadata?: TelesalesTaskActivityMetadata
}

type StatusDropdownOption = {
  id: string
  label: string
}

interface MetadataConfigModalProps {
  activity: LocalActivity | null
  statusOptions: StatusDropdownOption[]
  isOpen: boolean
  onClose: () => void
  onSave: (metadata: TelesalesTaskActivityMetadata) => void
}

const orderStatusOptions = Object.values(OrderStatus).map((status) => ({
  id: status,
  label: status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, " "),
}))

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
      .filter((action) => Boolean(action.id) && Boolean(action.targetStatusId))
      .map((action): ScheduledAction | null => {
        if (action.type === "time") {
          const timeAction = action as TimeBasedScheduledAction
          if (!timeAction.delayMs || !timeAction.targetStatusId) return null
          return {
            type: "time",
            id: timeAction.id,
            delayMs: timeAction.delayMs,
            targetStatusId: timeAction.targetStatusId,
            conditions: timeAction.conditions,
            isActive: timeAction.isActive,
          }
        } else if (action.type === "order_status") {
          const orderAction = action as OrderStatusBasedScheduledAction
          if (!orderAction.targetStatusId || !orderAction.orderStatuses?.length) return null
          return {
            type: "order_status",
            id: orderAction.id,
            targetStatusId: orderAction.targetStatusId,
            orderStatuses: orderAction.orderStatuses.filter(Boolean),
            isActive: orderAction.isActive,
          }
        }
        return null
      })
      .filter((action): action is ScheduledAction => action !== null)

    if (sanitized.length > 0) {
      next.scheduledActions = sanitized
    }
  }

  if (!next.isCompleteAction && !next.allowedGroupTypes && !next.scheduledActions) {
    return null
  }

  return next
}

export default function MetadataConfigModal({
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
  const [scheduledActions, setScheduledActions] = useState<ScheduledAction[]>(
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

  const handleAddScheduledAction = (type: "time" | "order_status") => {
    if (type === "time") {
      const newAction: TimeBasedScheduledAction = {
        type: "time",
        id: `action-${Date.now()}`,
        delayMs: 3600000, // 1 giờ mặc định
        targetStatusId: statusOptions[0]?.id || "",
        conditions: {
          requireStatusUnchanged: true,
        },
        isActive: true,
      }
      setScheduledActions([...scheduledActions, newAction])
    } else {
      const newAction: OrderStatusBasedScheduledAction = {
        type: "order_status",
        id: `action-${Date.now()}`,
        targetStatusId: statusOptions[0]?.id || "",
        orderStatuses: [],
        isActive: true,
      }
      setScheduledActions([...scheduledActions, newAction])
    }
  }

  const handleRemoveScheduledAction = (id: string) => {
    setScheduledActions(scheduledActions.filter((a) => a.id !== id))
  }

  const handleUpdateScheduledAction = (id: string, field: string, value: any) => {
    setScheduledActions(
      scheduledActions.map((a) => {
        if (a.id !== id) return a
        if (a.type === "time") {
          return { ...a, [field]: value } as TimeBasedScheduledAction
        } else {
          return { ...a, [field]: value } as OrderStatusBasedScheduledAction
        }
      }),
    )
  }

  const handleUpdateOrderStatuses = (id: string, orderStatuses: string[]) => {
    setScheduledActions(
      scheduledActions.map((a) => {
        if (a.id === id && a.type === "order_status") {
          return { ...a, orderStatuses } as OrderStatusBasedScheduledAction
        }
        return a
      }),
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
    <Modal isOpen={isOpen} onClose={onClose} title="Cấu hình metadata - Hành động tự động">
      <div className="p-4 h-[60vh] w-[50vw] overflow-y-auto">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 rounded border border-gray-200 bg-gray-50 p-3">
            <div>
              <p className="text-sm font-medium text-gray-800">
                Hoàn tất task sau khi chuyển trạng thái
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Khi bật, task sẽ được đánh dấu hoàn tất. Scheduler vẫn có thể tạo task mới dựa trên
                cấu hình bên dưới.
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
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleAddScheduledAction("time")}
                  className="px-3 py-2 text-xs bg-primary text-white rounded hover:bg-primary/90"
                >
                  Thêm theo thời gian
                </button>
                <button
                  type="button"
                  onClick={() => handleAddScheduledAction("order_status")}
                  className="px-3 py-2 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Thêm theo đơn hàng
                </button>
              </div>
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
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-gray-700">
                          Hành động #{idx + 1}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                          {action.type === "time" ? "Theo thời gian" : "Theo đơn hàng"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveScheduledAction(action.id)}
                        className="p-1 hover:bg-red-100 rounded"
                      >
                        <X size={14} className="text-red-600" />
                      </button>
                    </div>

                    {action.type === "time" ? (
                      <>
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
                                if (inputValue === "") return
                                const minutes = parseInt(inputValue, 10)
                                if (!isNaN(minutes) && minutes >= 0) {
                                  const ms = minutes * 60000
                                  handleUpdateScheduledAction(action.id, "delayMs", ms)
                                }
                              }}
                              placeholder="Nhập số phút"
                              className="w-full h-7 px-2 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                            <p className="text-xs text-gray-500 mt-1 font-medium">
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
                                handleUpdateScheduledAction(action.id, "targetStatusId", status.id)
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
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-xs text-gray-600 mb-1 block">
                              Trạng thái mục tiêu
                            </label>
                            <DefaultSelectDropdown
                              options={statusOptions}
                              value={action.targetStatusId}
                              onChange={(status) =>
                                handleUpdateScheduledAction(action.id, "targetStatusId", status.id)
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

                          <div>
                            <label className="text-xs text-gray-600 mb-1 block">
                              Trạng thái đơn hàng (khi đơn hàng ở các trạng thái này sẽ trigger)
                            </label>
                            <DefaultSelectDropdown
                              options={orderStatusOptions}
                              value={action.orderStatuses}
                              onChange={(selected) => {
                                const values = Array.isArray(selected)
                                  ? selected.map((s) => s.id)
                                  : [selected.id]
                                handleUpdateOrderStatuses(action.id, values)
                              }}
                              getLabel={(s) => s.label}
                              getValue={(s) => s.id}
                              placeholder="Chọn trạng thái đơn hàng..."
                              className="w-full"
                              buttonClassName={dropdownButtonClass}
                              searchable={true}
                              closeAfterSelect={false}
                              usePortal={true}
                            />
                            {action.orderStatuses && action.orderStatuses.length > 0 && (
                              <div className="mt-1 flex flex-wrap gap-1">
                                {action.orderStatuses.map((status) => {
                                  const option = orderStatusOptions.find((o) => o.id === status)
                                  return (
                                    <span
                                      key={status}
                                      className="text-xs px-2 py-0.5 rounded bg-gray-200 text-gray-700"
                                    >
                                      {option?.label || status}
                                    </span>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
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
                      </>
                    )}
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
