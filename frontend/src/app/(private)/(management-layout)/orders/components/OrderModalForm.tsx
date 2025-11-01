"use client"

import Button from "@/components/common/button/Button"
import { BaseTextarea } from "@/components/common/form"
import { Order } from "@/features/orders"
import { formatCurrency, formatDate, formatNumber, formatViCurrency } from "@/lib/server"

type OrderModalFormProps = {
  order?: Order
  onClose: () => void
  onSuccess: () => void
}

export default function OrderModalForm({
  order,
  onClose,
  onSuccess,
}: OrderModalFormProps) {

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      onSuccess()
      onClose()
    } catch (error) {
      console.error("Column save failed:", error)
      alert("Có lỗi xảy ra khi lưu cột")
    }
  }

  return (
    <div className="w-[75vw] bg-white rounded-md">
      <form onSubmit={handleSubmit}>
        <div className="mb-4 px-4 pt-4">
          {order?.orderNumber}
          <div className="space-y-1">
            {order?.items?.map((item, index) => (
              <div
                key={item.id}
                className="grid grid-cols-5 py-2 bg-slate-50"
              >
                <div className="">
                  {index + 1}
                </div>
                <div className="">
                  {item.title}
                </div>
                <div className="">
                  {item.subtitle}
                </div>
                <div className="">
                  <div className="flex items-center gap-2">
                    <p>
                      {formatCurrency(item.price)}
                    </p>
                    <p>
                      x{formatNumber(item.quantity)}
                    </p>
                  </div>
                  {formatCurrency(item.total)}
                </div>
                <div className="">
                  {formatDate(item.updatedAt)}
                </div>
                <div className="">

                </div>
              </div>
            ))}


          </div>
          <div className="flex justify-end font-bold text-[1.1rem] text-primary">
            {formatViCurrency(order?.totalAmount ?? 0)}
          </div>
          <div className="space-y-2">
            <BaseTextarea
              value={order?.notes}
            />
            <BaseTextarea
              value={order?.customerNote}
            />
          </div>
          {order?.shippingAddress?.city}
          {order?.shippingAddress?.country}
          {order?.shippingAddress?.state}
          {order?.shippingAddress?.street1}
        </div>

        <div className="border-t border-line flex justify-end gap-3 p-4">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6">
            Xác nhận
          </Button>
        </div>
      </form>
    </div>
  )
}
