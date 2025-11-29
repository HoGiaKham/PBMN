"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { queryClientParams } from "@/lib/server"
import { getAllProducts } from "@/features/products"
import { OrderForm } from "@/components/common/order-form"
import Modal from "@/components/common/modal/Modal"
import type { Order } from "@/features/orders"

type OrderModalFormProps = {
  order?: Order
  isOpen: boolean
  onClose: () => void
  onAfterUpdate?: (order: Order) => void
}

export default function OrderModalForm({ order, isOpen, onClose, onAfterUpdate }: OrderModalFormProps) {
  // Fetch all products for the order form
  const { data: productsData } = useQuery({
    queryKey: ["products", "all-for-order"],
    queryFn: () => getAllProducts({ page: 1, limit: 1000 }),
    ...queryClientParams,
  })

  // Format products for OrderForm
  const availableProducts = useMemo(() => {
    if (!productsData?.data) return []
    return productsData.data.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      unit: product.unit || undefined,
      category: product.category ? { name: product.category.name } : undefined,
      weight: product.weight ?? undefined,
      length: product.length ?? undefined,
      width: product.width ?? undefined,
      height: product.height ?? undefined,
    }))
  }, [productsData])

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={order ? `Chi tiết đơn hàng #${order.orderNumber}` : "Chi tiết đơn hàng"}
    >
      {!order ? (
        <div className="w-[75vw] bg-white rounded-md p-6 text-center text-gray-500">
          Không có thông tin đơn hàng
        </div>
      ) : (
        <OrderForm
          order={order}
          customerId={order.customerId || undefined}
          availableProducts={availableProducts}
          onSuccess={(updatedOrder) => {
            onAfterUpdate?.(updatedOrder)
          }}
          onCancel={onClose}
        />
      )}
    </Modal>
  )
}
