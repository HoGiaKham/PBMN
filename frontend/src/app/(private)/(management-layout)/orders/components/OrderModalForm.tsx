"use client"

import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { queryClientParams } from "@/lib/server"
import { getAllProducts } from "@/features/products"
import { OrderForm } from "@/components/common/order-form"
import Modal from "@/components/common/modal/Modal"
import type { Order } from "@/features/orders"

type OrderModalFormProps = {
  orderId?: string
  isOpen: boolean
  onClose: () => void
  onSuccess?: (order: Order) => void
}

export default function OrderModalForm({ orderId, isOpen, onClose, onSuccess }: OrderModalFormProps) {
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
      title="Chi tiết đơn hàng"
    >
      <OrderForm
        orderId={orderId}
        availableProducts={availableProducts}
        onSuccess={onSuccess}
        onCancel={onClose}
      />
    </Modal>
  )
}
