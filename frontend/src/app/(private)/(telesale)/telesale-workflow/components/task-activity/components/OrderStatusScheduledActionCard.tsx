import MultiSelectDropdown from "@/components/common/form/dropdown/MultiSelectDropdown"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { OrderStatusBasedScheduledAction } from "@/features/telesales/types"
import { ORDER_STATUS_CONFIG, OrderStatus } from "@/features/orders"
import clsx from "clsx"

type StatusDropdownOption = {
  id: string
  label: string
}

interface Props {
  action: OrderStatusBasedScheduledAction
  statusOptions: StatusDropdownOption[]
  orderStatusOptions: StatusDropdownOption[]
  dropdownButtonClass: string
  onUpdate: (id: string, field: string, value: any) => void
  onUpdateOrderStatuses: (id: string, orderStatuses: string[]) => void
}

export default function OrderStatusScheduledActionCard({
  action,
  statusOptions,
  orderStatusOptions,
  dropdownButtonClass,
  onUpdate,
  onUpdateOrderStatuses,
}: Props) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-gray-600 mb-1 block">Trạng thái mục tiêu</label>
          <DefaultSelectDropdown
            options={statusOptions}
            value={action.targetStatusId}
            onChange={(status) => onUpdate(action.id, "targetStatusId", status.id)}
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
          <MultiSelectDropdown
            options={orderStatusOptions}
            value={
              orderStatusOptions.filter((o) => action.orderStatuses?.includes(o.id)) ?? []
            }
            onChange={(selectedOptions) =>
              onUpdateOrderStatuses(
                action.id,
                selectedOptions.map((s) => s.id),
              )
            }
            getLabel={(s) => s.label}
            getValue={(s) => s.id}
            placeholder="Chọn trạng thái đơn hàng..."
            className="w-full"
            buttonClassName={dropdownButtonClass}
            searchable={true}
            closeAfterSelect={false}
            allowClear
          />
        </div>
      </div>
      {action.orderStatuses && action.orderStatuses.length > 0 && (
        <div className="flex items-center flex-wrap gap-1">
          {action.orderStatuses.map((status) => {
            const option = orderStatusOptions.find((o) => o.id === status)
            return (
              <span
                key={status}
                className={clsx(
                  "text-xs px-2 py-0.5 border rounded-full",
                  ORDER_STATUS_CONFIG[status as OrderStatus]?.color,
                  ORDER_STATUS_CONFIG[status as OrderStatus]?.borderColor,
                )}
              >
                {ORDER_STATUS_CONFIG[status as OrderStatus]?.label || status}
              </span>
            )
          })}
        </div>
      )}
    </div>
  )
}

