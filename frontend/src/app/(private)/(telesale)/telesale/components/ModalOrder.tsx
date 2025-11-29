"use client"

import { showErrorToast } from "@/components/common/ToastMessage"
import Modal from "@/components/common/modal/Modal"
import { TelesaleOrderForm } from "@/components/common/order-form"
import { TelesalesTask } from "@/features/telesales/types"
import type { Order } from "@/features/orders"
import { getOrderById } from "@/features/orders"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"
import { memo, useEffect, useMemo, useState } from "react"

interface ModalOrderProps {
  task: TelesalesTask | null
  isOpen: boolean
  onClose: () => void
}

// Skeleton Components (giữ nguyên UI cũ để trải nghiệm tải dữ liệu mượt mà)
function OrderFormSkeleton() {
  return (
    <div className="overflow-hidden">
      <div className="p-4 w-[90vw] overflow-y-hidden">
        <div className="h-full grid grid-cols-[460px_1fr] gap-0 bg-white">
          {/* Column 1: Customer info skeleton */}
          <div className="h-[70vh] flex flex-col min-h-0 overflow-y-scroll custom-scrollbar rounded-l-md border border-r-0 border-line">
            <section className="border-r border-line">
              <header className="flex items-center justify-between border-b border-line px-4 py-3">
                <div>
                  <div className="h-2.5 w-20 bg-slate-200 rounded animate-pulse mb-1.5" />
                  <div className="h-3 w-40 bg-slate-200 rounded animate-pulse" />
                </div>
              </header>
              <div className="p-4 space-y-4">
                {/* Customer fields skeleton */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                  <div className="h-9 bg-slate-200 rounded animate-pulse" />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                </div>
                <div className="border-t border-line pt-4 space-y-4">
                  <div className="space-y-1.5">
                    <div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
                    <div className="h-24 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
                    <div className="h-24 bg-slate-200 rounded animate-pulse" />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Column 2: Right side skeleton - Products (top) + Payment & Summary (bottom grid) */}
          <div className="h-[70vh] flex flex-col rounded-r-md border border-line border-l-0">
            {/* Products skeleton - Top */}
            <div className="flex-1 min-h-0 flex flex-col border-b border-line">
              <section className="h-full overflow-y-hidden flex flex-col">
                <header className="flex items-center justify-between border-b border-line px-4 py-3 flex-shrink-0">
                  <div>
                    <div className="h-2.5 w-16 bg-slate-200 rounded animate-pulse mb-1.5" />
                    <div className="h-3 w-36 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="h-8 w-32 bg-slate-200 rounded animate-pulse" />
                </header>
                <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-16 bg-slate-200 rounded animate-pulse" />
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* Payment & Summary skeleton - Bottom Grid */}
            <div className="grid grid-cols-2 gap-0 flex-shrink-0 border-t border-line">
              {/* Payment skeleton - Left */}
              <div className="flex flex-col border-r border-line">
                <header className="border-b border-line px-4 py-3 flex-shrink-0">
                  <div className="h-2.5 w-28 bg-slate-200 rounded animate-pulse mb-1.5" />
                  <div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
                </header>
                <div className="p-4 space-y-4 flex-1">
                  <div className="space-y-1.5">
                    <div className="h-3 w-28 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-3 w-28 bg-slate-200 rounded animate-pulse" />
                    <div className="h-9 bg-slate-200 rounded animate-pulse" />
                  </div>
                </div>
              </div>

              {/* Summary skeleton - Right */}
              <div className="flex flex-col">
                <header className="border-b border-line px-4 py-3 flex-shrink-0">
                  <div className="h-2.5 w-20 bg-slate-200 rounded animate-pulse mb-1.5" />
                  <div className="h-3 w-28 bg-slate-200 rounded animate-pulse" />
                </header>
                <div className="p-4 space-y-3 flex-1 flex flex-col">
                  <div className="space-y-3">
                    <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
                    <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
                    <div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
                    <div className="h-8 w-full bg-slate-200 rounded animate-pulse mt-3" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="p-3 border-t border-line">
        <div className="flex items-center justify-end gap-2">
          <div className="h-9 w-20 bg-slate-200 rounded-df animate-pulse" />
          <div className="h-9 w-32 bg-slate-200 rounded-df animate-pulse" />
        </div>
      </div>
    </div>
  )
}

const ModalOrder = memo(({ task, isOpen, onClose }: ModalOrderProps) => {
  const [order, setOrder] = useState<Order | null>(null)
  const [loadingOrder, setLoadingOrder] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)

  // Load order when modal opens and task has orderId
  useEffect(() => {
    if (isOpen && task?.orderId) {
      setLoadingOrder(true)
      getOrderById(task.orderId)
        .then((orderData) => {
          setOrder(orderData)
        })
        .catch((error: any) => {
          console.error("Failed to load order:", error)
          showErrorToast({
            title: "Không thể tải đơn hàng",
            content: error?.message || "Vui lòng thử lại sau",
          })
        })
        .finally(() => {
          setLoadingOrder(false)
          setIsInitializing(false)
        })
    } else {
      setOrder(null)
      // Delay để hiển thị skeleton một chút
      setTimeout(() => setIsInitializing(false), 300)
    }
  }, [isOpen, task?.orderId])

  // Lấy products từ flow của task
  const { getProductsByFlowId } = useTelesalesUserSettings()
  const availableProductList = useMemo(() => {
    if (!task?.flowId) return []
    const products = getProductsByFlowId(task.flowId)
    return products.map((p) => ({
      id: p.productId,
      name: p.productName || "",
      price: p.price || 0,
      unit: p.unit || undefined,
      category: p.categoryName ? { name: p.categoryName } : undefined,
    }))
  }, [getProductsByFlowId, task?.flowId])

  const title = task
    ? task.orderId
      ? `Chỉnh sửa đơn hàng - ${task.customerName || task.phone || "Khách hàng"}`
      : `Tạo đơn hàng - ${task.customerName || task.phone || "Khách hàng"}`
    : "Tạo đơn hàng"

  if (!task) {
    return (
      <Modal title={title} isOpen={isOpen} onClose={onClose}>
        <div className="p-6 text-center text-sm text-slate-500">
          Không tìm thấy thông tin khách hàng. Vui lòng thử lại.
        </div>
      </Modal>
    )
  }

  return (
    <Modal title={title} isOpen={isOpen} onClose={onClose}>
      {isInitializing || loadingOrder ? (
        <OrderFormSkeleton />
      ) : (
        <TelesaleOrderForm
          task={task}
          order={order || undefined}
          availableProducts={availableProductList}
          onCancel={onClose}
          onSuccess={() => {
            onClose()
          }}
        />
      )}
    </Modal>
  )
})

ModalOrder.displayName = "ModalOrder"

export default ModalOrder