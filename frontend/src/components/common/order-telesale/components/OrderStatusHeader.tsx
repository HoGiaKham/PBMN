"use client"

import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import type { Order } from "@/features/orders"
import { ORDER_STATUS_CONFIG } from "@/features/orders"
import type { UserInGroup } from "@/features/telesales/types"
import { OrderStatus, SHIPMENT_STATUS_CONFIG, ShipmentStatus } from "@/lib/shared/enums/order.enums"
import clsx from "clsx"
import { memo, useMemo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import { OrderStatusActions } from "./OrderStatusActions"

interface OrderStatusHeaderProps {
  order: Order | null | undefined
  onStatusUpdated?: (updatedOrder: Order) => void
  updateField: <K extends keyof OrderFormSchema>(field: K, value: OrderFormSchema[K]) => void
  disabled?: boolean
  users?: UserInGroup[]
  assignedUserId?: string | null
}

export const OrderStatusHeader = memo(
  ({
    order,
    onStatusUpdated,
    updateField,
    disabled = false,
    users = [],
    assignedUserId: assignedUserIdProp,
  }: OrderStatusHeaderProps) => {
    const { watch } = useFormContext<OrderFormSchema>()
    const assignedUserId = watch("assignedUserId")
    const { currentUser } = useAuthStore()

    const availableUsers = useMemo(() => {
      if (!currentUser) return []
      if (users.length === 0) {
        return [
          {
            userId: currentUser.id,
            fullName: currentUser.fullName,
            username: currentUser.username,
          },
        ]
      }
      return users
    }, [users, currentUser])

    const statusBadgeMessage = useMemo(() => {
      if (!order) return null
      if (order.orderStatus === OrderStatus.NEW) {
        return "Đơn hàng mới cần bạn xác nhận"
      }
      if (order.orderStatus === OrderStatus.CONFIRMED) {
        return "Bạn đã xác nhận đơn hàng. Đơn hàng đang chờ để vận đơn"
      }
      return null
    }, [order])

    const shipment = useMemo(() => {
      if (!order) return null
      return order.currentShipment || order.lastShipment
    }, [order])

    const orderStatusConfig = useMemo(() => {
      if (!order) return null
      return ORDER_STATUS_CONFIG[order.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
    }, [order])

    const shipmentStatusConfig = useMemo(() => {
      if (!shipment) return null
      return SHIPMENT_STATUS_CONFIG[shipment.status as ShipmentStatus]
    }, [shipment])

    // useEffect(() => {
    //   console.log(assignedUserIdProp)

    //   updateField("assignedUserId", assignedUserIdProp)
    // }, [order?.id, assignedUserIdProp])

    return (
      <div
        className={clsx(
          "shrink-0 px-4 py-2.5 flex items-center justify-between border-b border-line",
        )}
      >
        {/* Bên trái: Trạng thái đơn hàng, vận đơn, mã vận đơn và message */}
        <div className="flex items-center gap-5 flex-1">
          {/* Assigned User Dropdown */}
          <div className="flex items-center gap-1.5 text-xs min-w-[200px]">
            <span className="text-slate-600 font-medium min-w-max">Nhân viên sale:</span>
            <DefaultSelectDropdown
              options={availableUsers}
              value={assignedUserId}
              getLabel={(user) => user.fullName || user.username || ""}
              getValue={(user) => user.userId}
              placeholder="Chọn nhân viên"
              onChange={(user) => {
                const userId = user ? user.userId : null
                updateField("assignedUserId", userId)
              }}
              buttonClassName="!py-2 !px-2 !text-xs"
              dropdownClassName="!min-w-[200px]"
              disabled={disabled}
            />
          </div>

          {/* Is Urgent Checkbox */}
          <div className="flex items-center gap-1.5 text-xs">
            <DefaultCheckbox
              checked={watch("isUrgent") || false}
              onChange={(checked) => {
                updateField("isUrgent", checked)
              }}
              disabled={disabled}
              title="Đánh dấu đơn hàng cần xử lý gấp"
            />
            <span className="text-slate-600 font-medium select-none">Đơn gấp</span>
          </div>

          {/* Disable Generate Invoice Checkbox */}
          <div className="flex items-center gap-1.5 text-xs">
            <DefaultCheckbox
              checked={watch("disableGenerateInvoice") || false}
              onChange={(checked) => {
                updateField("disableGenerateInvoice", checked)
              }}
              disabled={disabled}
              title="Không tự động tạo hóa đơn"
            />
            <span className="text-slate-600 font-medium select-none">Không tự tạo hóa đơn</span>
          </div>

          {/* Order Status */}
          {order && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-600 font-medium">Đơn hàng:</span>
              <span
                className={clsx(
                  "px-2 py-0.5 rounded-full font-semibold border",
                  orderStatusConfig?.color || "bg-slate-100",
                  orderStatusConfig?.borderColor || "border-slate-700",
                )}
              >
                {orderStatusConfig?.label || order.orderStatus}
              </span>
            </div>
          )}

          {/* Shipment Status */}
          {shipment && shipmentStatusConfig && (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-600 font-medium">Vận đơn:</span>
              <span
                className={clsx(
                  "px-2 py-0.5 rounded-full font-semibold border",
                  shipmentStatusConfig.bgColor,
                  shipmentStatusConfig.textColor,
                )}
              >
                {shipmentStatusConfig.label}
              </span>
              {/* {shipment.trackingNumber && (
							<span className="text-slate-500">#{shipment.trackingNumber}</span>
						)} */}
            </div>
          )}

          {/* Message báo hiệu */}
          {statusBadgeMessage && (
            <span className="text-[0.775rem] font-medium text-green-800">{statusBadgeMessage}</span>
          )}
        </div>

        {/* Bên phải: Action buttons */}
        <OrderStatusActions order={order} onStatusUpdated={onStatusUpdated} />
      </div>
    )
  },
)

OrderStatusHeader.displayName = "OrderStatusHeader"
