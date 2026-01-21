"use client"

import Checkbox from "@/components/common/form/Checkbox"
import Modal from "@/components/common/modal/Modal"
import type {
  OrderStatusBasedScheduledAction,
  ScheduledAction,
  TelesalesTaskActivityMetadata,
  TimeBasedScheduledAction,
} from "@/features/telesales/types"
import { OrderStatus } from "@/lib/shared/enums/order.enums"
import { useEffect, useState } from "react"
import ScheduledActionsSection from "./ScheduledActionsSection"
import { ORDER_STATUS_CONFIG } from "@/features/orders"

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
  label: ORDER_STATUS_CONFIG[status]?.label,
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

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cấu hình metadata - Hành động tự động">
      <div className="h-[60vh] w-[50vw] overflow-y-scroll custom-scrollbar">
        <div className="border-r border-line h-full">
          <div className="p-4">
            <div className="flex items-center justify-between gap-4 rounded border border-gray-200 bg-gray-50 p-3">
              <div>
                <p className="text-sm font-medium text-gray-800">
                  Hoàn tất task sau khi chuyển trạng thái
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Khi bật, task sẽ được đánh dấu hoàn tất. Scheduler vẫn có thể tạo task mới dựa
                  trên cấu hình bên dưới.
                </p>
              </div>
              <Checkbox
                checked={metadata?.isCompleteAction ?? false}
                onChange={handleToggleCompleteAction}
                size="md"
                color="green"
              />
            </div>
          </div>

          <div className="p-4 border-t border-line">
            <ScheduledActionsSection
              statusOptions={statusOptions}
              orderStatusOptions={orderStatusOptions}
              scheduledActions={scheduledActions}
              dropdownButtonClass={dropdownButtonClass}
              onAdd={handleAddScheduledAction}
              onRemove={handleRemoveScheduledAction}
              onUpdate={handleUpdateScheduledAction}
              onUpdateOrderStatuses={handleUpdateOrderStatuses}
            />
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
