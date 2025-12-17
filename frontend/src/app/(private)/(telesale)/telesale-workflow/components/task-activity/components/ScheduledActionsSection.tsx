import Checkbox from "@/components/common/form/Checkbox"
import type { OrderStatusBasedScheduledAction, ScheduledAction, TimeBasedScheduledAction } from "@/features/telesales/types"
import { LuX as X } from "react-icons/lu"
import OrderStatusScheduledActionCard from "./OrderStatusScheduledActionCard"
import TimeScheduledActionCard from "./TimeScheduledActionCard"

type StatusDropdownOption = {
  id: string
  label: string
}

interface Props {
  statusOptions: StatusDropdownOption[]
  orderStatusOptions: StatusDropdownOption[]
  scheduledActions: ScheduledAction[]
  dropdownButtonClass: string
  onAdd: (type: "time" | "order_status") => void
  onRemove: (id: string) => void
  onUpdate: (id: string, field: string, value: any) => void
  onUpdateOrderStatuses: (id: string, orderStatuses: string[]) => void
}

export default function ScheduledActionsSection({
  statusOptions,
  orderStatusOptions,
  scheduledActions,
  dropdownButtonClass,
  onAdd,
  onRemove,
  onUpdate,
  onUpdateOrderStatuses,
}: Props) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-medium text-gray-700">Hành động tự động (Scheduled Actions)</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onAdd("time")}
            className="px-3 py-2 text-xs bg-primary text-white rounded hover:bg-primary/90"
          >
            Thêm theo thời gian
          </button>
          <button
            type="button"
            onClick={() => onAdd("order_status")}
            className="px-3 py-2 text-xs bg-primary text-white rounded hover:bg-primary/90"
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
          {scheduledActions.map((action) => (
            <div key={action.id} className="p-3 border border-gray-200 rounded bg-gray-50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700">
                    {action.type === "time" ? "Theo thời gian" : "Theo đơn hàng"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(action.id)}
                  className="p-1 hover:bg-red-100 rounded"
                  aria-label="Remove action"
                >
                  <X size={14} className="text-red-600" />
                </button>
              </div>

              {action.type === "time" ? (
                <TimeScheduledActionCard
                  action={action as TimeBasedScheduledAction}
                  statusOptions={statusOptions}
                  dropdownButtonClass={dropdownButtonClass}
                  onUpdate={onUpdate}
                />
              ) : (
                <OrderStatusScheduledActionCard
                  action={action as OrderStatusBasedScheduledAction}
                  statusOptions={statusOptions}
                  orderStatusOptions={orderStatusOptions}
                  dropdownButtonClass={dropdownButtonClass}
                  onUpdate={onUpdate}
                  onUpdateOrderStatuses={onUpdateOrderStatuses}
                />
              )}

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-1.5 text-xs text-gray-600">
                  <Checkbox
                    checked={action.isActive !== false}
                    onChange={(checked) => onUpdate(action.id, "isActive", checked)}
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
  )
}

