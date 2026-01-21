import Checkbox from "@/components/common/form/Checkbox"
import type {
  OrderStatusBasedScheduledAction,
  ScheduledAction,
  TimeBasedScheduledAction,
} from "@/features/telesales/types"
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
        <div className="text-xs text-slate-400 italic p-4 border border-dashed rounded">
          Chưa có hành động tự động nào
        </div>
      ) : (
        <div className="space-y-3">
          {scheduledActions.map((action) => (
            <div
              key={action.id}
              className="p-3 border border-gray-200 rounded bg-gray-50 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1.5 text-xs text-slate-600">
                    <Checkbox
                      checked={action.isActive !== false}
                      onChange={(checked) => onUpdate(action.id, "isActive", checked)}
                      size="sm"
                      color="green"
                    />
                    Kích hoạt - {action.type === "time" ? "Theo thời gian" : "Theo đơn hàng"}
                  </label>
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
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
