"use client"

import { useState, useEffect, useMemo } from "react"
import Modal from "@/components/common/modal/Modal"
import Button from "@/components/common/button/Button"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import { showToast } from "@/components/common/ToastMessage"
import type { IntegrationConfig } from "@/features/integration-config"
import type { Order } from "@/features/orders"
import { getProviderName } from "@/lib/shared/enums/integration.enums"
import { updateOrderShipping } from "@/features/orders/services/order.service"

interface UpdateOrderShippingModalProps {
  open: boolean
  orderId: string | null
  orderNumber: number | null
  order?: Order | null
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  onClose: () => void
  onSuccess: () => void
}

export default function UpdateOrderShippingModal({
  open,
  orderId,
  orderNumber,
  order,
  configs,
  loadingConfigs,
  onClose,
  onSuccess,
}: UpdateOrderShippingModalProps) {
  const [selectedConfigId, setSelectedConfigId] = useState<string>("")
  const [trackingNumber, setTrackingNumber] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Filter configs chỉ lấy active shipping configs
  const shippingConfigs = useMemo(() => {
    return configs.filter((config) => config.isActive)
  }, [configs])

  // Load default values from current shipment when modal opens
  useEffect(() => {
    if (open && order) {
      const currentShipment = order.currentShipment || order.lastShipment
      if (currentShipment) {
        // Set tracking number from current shipment
        if (currentShipment.trackingNumber) {
          setTrackingNumber(currentShipment.trackingNumber)
        }

        // Set config ID from current shipment metadata
        if (currentShipment.metadata?.configId) {
          setSelectedConfigId(currentShipment.metadata.configId)
        }
      } else {
        // Reset if no shipment
        setSelectedConfigId("")
        setTrackingNumber("")
      }
    } else if (open) {
      // Reset when modal opens without order data
      setSelectedConfigId("")
      setTrackingNumber("")
    }
  }, [open, order])

  const handleSubmit = async () => {
    if (!orderId) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không tìm thấy đơn hàng",
      })
      return
    }

    if (!selectedConfigId) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Vui lòng chọn đơn vị vận chuyển",
      })
      return
    }

    if (!trackingNumber.trim()) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Vui lòng nhập mã đơn",
      })
      return
    }

    const selectedConfig = shippingConfigs.find((c) => c.id === selectedConfigId)
    if (!selectedConfig) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không tìm thấy cấu hình vận chuyển",
      })
      return
    }

    setIsSubmitting(true)
    try {
      await updateOrderShipping(orderId, {
        shippingProvider: selectedConfig.provider,
        trackingNumber: trackingNumber.trim(),
        configId: selectedConfig.id,
      })

      showToast({
        status: "success",
        title: "Cập nhật thành công",
        content: `Đã cập nhật thông tin vận chuyển cho đơn hàng #${orderNumber}`,
      })

      onSuccess()
      onClose()
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Cập nhật thất bại",
        content: error?.message || "Không thể cập nhật thông tin vận chuyển",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const title = useMemo(() => {
    if (!orderNumber) {
      return "Cập nhật thông tin vận chuyển"
    }
    return `Cập nhật thông tin vận chuyển - Đơn #${orderNumber}`
  }, [orderNumber])

  return (
    <Modal isOpen={open} onClose={onClose} title={title}>
       <div className="w-[700px]">
         <div className="p-4">
           <div className="mb-4">
             <h3 className="text-base font-semibold text-gray-900 mb-1">
               Cập nhật thông tin vận chuyển
             </h3>
             <p className="text-sm text-gray-600">
               Chọn đơn vị vận chuyển và nhập mã đơn để cập nhật thông tin vận đơn cho đơn hàng #{orderNumber}
             </p>
           </div>
          <div className="grid grid-cols-2 items-center gap-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Đơn vị vận chuyển <span className="text-red-500">*</span>
              </label>
              {loadingConfigs ? (
                <div className="text-sm text-gray-500">Đang tải danh sách...</div>
              ) : shippingConfigs.length === 0 ? (
                <div className="text-sm text-red-500">
                  Không có đơn vị vận chuyển nào khả dụng
                </div>
              ) : (
                <DefaultSelectDropdown
                  options={shippingConfigs}
                  value={selectedConfigId || null}
                  onChange={(config) => setSelectedConfigId(config?.id || "")}
                  getLabel={(config) => `${getProviderName(config.provider)} - ${config.name}`}
                  getValue={(config) => config.id}
                  placeholder="Chọn đơn vị vận chuyển"
                  buttonClassName="input-normal"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mã đơn <span className="text-red-500">*</span>
              </label>
              <BaseTextInput
                type="text"
                value={trackingNumber}
                onChange={setTrackingNumber}
                placeholder="Nhập mã đơn vận chuyển"
                disabled={isSubmitting}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-line">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Hủy
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={isSubmitting || !selectedConfigId || !trackingNumber.trim()}
          >
            {isSubmitting ? "Đang cập nhật..." : "Cập nhật"}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

