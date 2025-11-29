"use client"

import { memo, useMemo, useState, useEffect } from "react"
import { IntegrationProvider, getProviderName } from "@/lib/shared/enums/integration.enums"
import { ShippingProvider } from "@/lib/shared/enums/order.enums"
import type {
  OrderShipmentFormProps,
  ShipmentFormItem,
  ShipmentItemDimensions,
} from "./types/shipment-form.types"
import { formatCurrency, formatViCurrency } from "@/lib/server"
import { calculateShippingFee, type CalculateShippingFeeResponse } from "@/features/orders/services/order-service"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import clsx from "clsx"

/**
 * Order Shipment Form
 * Form để tạo vận đơn từ đơn hàng
 * Layout 2 grid: Bên trái là đơn hàng hiện tại, bên phải là thông tin shipment sẽ tạo
 */
const OrderShipmentForm = memo(({
  order,
  configs,
  loadingConfigs,
  onSubmit,
  onCancel,
}: OrderShipmentFormProps) => {
  const [selectedConfigId, setSelectedConfigId] = useState<string | null>(null)
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null)
  const [itemsMap, setItemsMap] = useState<Record<string, ShipmentFormItem>>({})
  const [errors, setErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [calculatingFee, setCalculatingFee] = useState(false)
  const [feeResult, setFeeResult] = useState<CalculateShippingFeeResponse | null>(null)

  const selectedConfig = useMemo(
    () => configs.find((config) => config.id === selectedConfigId),
    [configs, selectedConfigId],
  )

  // Initialize items map từ order
  useEffect(() => {
    if (!order || !order.items || !Array.isArray(order.items)) {
      setItemsMap({})
      return
    }

    const newItemsMap: Record<string, ShipmentFormItem> = {}
    order.items.forEach((item) => {
      newItemsMap[item.id] = {
        ...item,
        dimensions: {
          weight: item.weight ? String(item.weight) : "",
          length: item.length ? String(item.length) : "",
          width: item.width ? String(item.width) : "",
          height: item.height ? String(item.height) : "",
        },
        enabled: true,
      }
    })
    setItemsMap(newItemsMap)
  }, [order])

  // Auto-select shop ID khi chọn GHN config
  useEffect(() => {
    if (!selectedConfig) {
      setSelectedShopId(null)
      return
    }

    if (
      selectedConfig.provider === IntegrationProvider.GHN &&
      Array.isArray(selectedConfig.config?.shopIds) &&
      selectedConfig.config.shopIds.length > 0
    ) {
      setSelectedShopId(selectedConfig.config.shopIds[0])
    } else {
      setSelectedShopId(null)
    }
  }, [selectedConfig])

  const handleSelectConfig = (configId: string | null) => {
    setSelectedConfigId(configId)
    setErrors([])
  }

  const handleItemDimensionChange = (
    itemId: string,
    field: keyof ShipmentItemDimensions,
    value: string,
  ) => {
    setItemsMap((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        dimensions: {
          ...prev[itemId]?.dimensions,
          [field]: value,
        },
      },
    }))
  }

  const handleItemToggle = (itemId: string, enabled: boolean) => {
    setItemsMap((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        enabled,
      },
    }))
  }

  const validateForm = (): { valid: boolean; issues: string[] } => {
    const issues: string[] = []

    if (!order) {
      issues.push("Không tìm thấy thông tin đơn hàng.")
      return { valid: false, issues }
    }

    if (!order.items || !Array.isArray(order.items) || order.items.length === 0) {
      issues.push("Đơn hàng không có sản phẩm.")
      return { valid: false, issues }
    }

    if (!selectedConfig) {
      issues.push("Vui lòng chọn cấu hình vận chuyển.")
    }

    if (
      selectedConfig?.provider === IntegrationProvider.GHN &&
      (!selectedShopId || selectedShopId.length === 0)
    ) {
      issues.push("Vui lòng chọn shop GHN sử dụng để tạo vận đơn.")
    }

    // Validate items
    const enabledItems = Object.values(itemsMap).filter((item) => item.enabled)
    if (enabledItems.length === 0) {
      issues.push("Vui lòng chọn ít nhất một sản phẩm để gửi.")
    }

    enabledItems.forEach((item) => {
      if (!item.price || item.price <= 0) {
        issues.push(`Sản phẩm "${item.title}" thiếu thông tin giá tiền hợp lệ.`)
      }

      const dims = item.dimensions
      if (!dims.weight || !dims.length || !dims.width || !dims.height) {
        issues.push(`Vui lòng nhập đủ cân nặng & kích thước cho "${item.title}".`)
      } else {
        const numbers = [dims.weight, dims.length, dims.width, dims.height].map(Number)
        if (numbers.some((value) => Number.isNaN(value) || value <= 0)) {
          issues.push(`Giá trị cân nặng/kích thước của "${item.title}" phải lớn hơn 0.`)
        }
      }
    })

    return { valid: issues.length === 0, issues }
  }

  const handleCalculateFee = async () => {
    if (!order || !selectedConfig) {
      setErrors(["Vui lòng chọn cấu hình vận chuyển."])
      return
    }

    const enabledItems = Object.values(itemsMap).filter((item) => item.enabled)
    if (enabledItems.length === 0) {
      setErrors(["Vui lòng chọn ít nhất một sản phẩm để tính phí."])
      return
    }

    // Validate items có đủ thông tin
    const validationIssues: string[] = []
    enabledItems.forEach((item) => {
      const dims = item.dimensions
      if (!dims.weight || !dims.length || !dims.width || !dims.height) {
        validationIssues.push(`Vui lòng nhập đủ cân nặng & kích thước cho "${item.title}".`)
      } else {
        const numbers = [dims.weight, dims.length, dims.width, dims.height].map(Number)
        if (numbers.some((value) => Number.isNaN(value) || value <= 0)) {
          validationIssues.push(`Giá trị cân nặng/kích thước của "${item.title}" phải lớn hơn 0.`)
        }
      }
    })

    if (validationIssues.length > 0) {
      setErrors(validationIssues)
      return
    }

    setErrors([])
    setCalculatingFee(true)
    setFeeResult(null)
    try {
      // Map provider enum từ IntegrationProvider sang ShippingProvider
      const providerMap: Partial<Record<IntegrationProvider, ShippingProvider>> = {
        [IntegrationProvider.GHN]: ShippingProvider.GHN,
        [IntegrationProvider.GHTK]: ShippingProvider.GHTK,
        [IntegrationProvider.VIETTEL_POST]: ShippingProvider.VIETTEL_POST,
      }

      const provider = providerMap[selectedConfig.provider] || ShippingProvider.GHN

      // Tính tổng weight từ items
      const totalWeight = enabledItems.reduce(
        (sum, item) => sum + Number(item.dimensions.weight || 0) * item.quantity,
        0,
      )

      // Tính kích thước tổng (lấy max của từng chiều)
      const totalLength = Math.max(...enabledItems.map((item) => Number(item.dimensions.length || 0)))
      const totalWidth = Math.max(...enabledItems.map((item) => Number(item.dimensions.width || 0)))
      const totalHeight = enabledItems.reduce(
        (sum, item) => sum + Number(item.dimensions.height || 0),
        0,
      )

      const result = await calculateShippingFee(order.id, {
        provider,
        configId: selectedConfig.id,
        // Địa chỉ đích từ order
        toProvinceId: order.shippingProvinceId,
        toDistrictId: order.shippingDistrictId,
        toWardId: order.shippingWardId,
        // Thông tin đơn hàng
        weight: totalWeight,
        length: totalLength,
        width: totalWidth,
        height: totalHeight,
        // Items
        items: enabledItems.map((item) => ({
          name: item.title,
          quantity: item.quantity,
          weight: Number(item.dimensions.weight || 0),
          length: Number(item.dimensions.length || 0),
          width: Number(item.dimensions.width || 0),
          height: Number(item.dimensions.height || 0),
        })),
      })

      setFeeResult(result)
    } catch (error: any) {
      setErrors([error.message || "Không thể tính phí vận chuyển. Vui lòng thử lại."])
    } finally {
      setCalculatingFee(false)
    }
  }

  const handleSubmit = async () => {
    const { valid, issues } = validateForm()
    if (!valid || !order || !selectedConfig) {
      setErrors(issues)
      return
    }

    setErrors([])
    setSubmitting(true)
    try {
      const enabledItems = Object.values(itemsMap).filter((item) => item.enabled)
      await onSubmit({
        order,
        config: selectedConfig,
        shopId: selectedShopId || undefined,
        items: enabledItems.map((item) => ({
          id: item.id,
          name: item.title,
          quantity: item.quantity,
          price: item.price,
          sku: item.sku,
          weight: Number(item.dimensions.weight || 0),
          length: Number(item.dimensions.length || 0),
          width: Number(item.dimensions.width || 0),
          height: Number(item.dimensions.height || 0),
        })),
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (!order) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-500">
        Không tìm thấy thông tin đơn hàng
      </div>
    )
  }

  const orderItems = order.items || []

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex-1 overflow-hidden grid grid-cols-2 gap-0 bg-white">
        {/* Left Grid: Order hiện tại trong hệ thống */}
        <div className="border-r border-line overflow-y-auto custom-scrollbar">
          <div className="p-4 space-y-4">
            <header className="border-b border-line pb-3">
              <p className="text-xs uppercase tracking-wide text-primary font-semibold">
                Đơn hàng trong hệ thống
              </p>
              <h5 className="text-sm font-semibold text-slate-900">
                Đơn hàng #{order.orderNumber}
              </h5>
            </header>

            {/* Order Info */}
            <div className="space-y-3">
              <div className="rounded-lg border border-line p-3 bg-slate-50">
                <div className="space-y-2 text-sm">
                  <div>
                    <p className="text-xs uppercase text-slate-500">Khách hàng</p>
                    <p className="font-semibold">{order.customer?.name || order.customerPhone}</p>
                    {order.customerPhone && <p className="text-xs text-slate-500">{order.customerPhone}</p>}
                  </div>
                  <div>
                    <p className="text-xs uppercase text-slate-500">Địa chỉ giao</p>
                    <p className="font-semibold">
                      {order.shippingAddressLine || order.shippingAddress?.address || "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase text-slate-500">Tổng tiền</p>
                    <p className="font-semibold text-primary">{formatCurrency(order.totalAmount)}</p>
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div className="space-y-2">
                <p className="text-sm font-semibold text-slate-900">Sản phẩm trong đơn</p>
                {orderItems.map((item) => (
                  <div key={item.id} className="rounded-lg border border-line p-3">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      SL: {item.quantity} • Giá: {formatViCurrency(item.price)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Grid: Shipment sẽ tạo */}
        <div className="overflow-y-auto custom-scrollbar">
          <div className="p-4 space-y-4">
            <header className="border-b border-line pb-3">
              <p className="text-xs uppercase tracking-wide text-primary font-semibold">
                Vận đơn sẽ tạo
              </p>
              <h5 className="text-sm font-semibold text-slate-900">
                Thông tin gửi cho {selectedConfig ? getProviderName(selectedConfig.provider) : "Provider"}
              </h5>
            </header>

            {/* Config Selection */}
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-2 block">
                  Cấu hình vận chuyển *
                </label>
                {loadingConfigs ? (
                  <p className="text-sm text-slate-500">Đang tải cấu hình...</p>
                ) : configs.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Chưa có cấu hình vận chuyển hoạt động. Vui lòng thêm trong mục Tích hợp.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {configs.map((config) => (
                      <button
                        key={config.id}
                        type="button"
                        onClick={() => handleSelectConfig(config.id)}
                        className={clsx(
                          "px-3 py-2 rounded-lg border text-left transition text-sm",
                          selectedConfigId === config.id
                            ? "border-primary bg-primary/5"
                            : "border-line hover:border-primary/30",
                        )}
                      >
                        <p className="font-semibold text-slate-900">{config.name}</p>
                        <p className="text-xs text-slate-500">
                          {getProviderName(config.provider)}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* GHN Shop Selection */}
              {selectedConfig?.provider === IntegrationProvider.GHN &&
                Array.isArray(selectedConfig.config?.shopIds) &&
                selectedConfig.config.shopIds.length > 0 && (
                  <div>
                    <label className="text-xs font-semibold text-slate-600 mb-2 block">
                      Chọn shop GHN *
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {selectedConfig.config.shopIds.map((shopId) => (
                        <label
                          key={shopId}
                          className={clsx(
                            "px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition",
                            selectedShopId === shopId
                              ? "border-primary text-primary"
                              : "border-line text-slate-600 hover:border-primary/40",
                          )}
                        >
                          <input
                            type="radio"
                            name="ghn-shop"
                            className="sr-only"
                            checked={selectedShopId === shopId}
                            onChange={() => setSelectedShopId(shopId)}
                          />
                          Shop ID {shopId}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

              {/* Items với dimensions */}
              <div className="space-y-3">
                <p className="text-sm font-semibold text-slate-900">Thông tin sản phẩm</p>
                {orderItems.map((item) => {
                  const shipmentItem = itemsMap[item.id]
                  if (!shipmentItem) return null

                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-line p-3 space-y-2 bg-white"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                          <p className="text-xs text-slate-500">
                            SL: {item.quantity} • Giá: {formatViCurrency(item.price)}
                          </p>
                        </div>
                        <ToggleSwitch
                          checked={shipmentItem.enabled}
                          onChange={(enabled) => handleItemToggle(item.id, enabled)}
                        />
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {(["weight", "length", "width", "height"] as const).map((field) => (
                          <label key={field} className="text-xs text-slate-600 space-y-1">
                            {field === "weight"
                              ? "Cân nặng (gram)"
                              : field === "length"
                                ? "Chiều dài (cm)"
                                : field === "width"
                                  ? "Chiều rộng (cm)"
                                  : "Chiều cao (cm)"}
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={shipmentItem.dimensions[field]}
                              onChange={(e) =>
                                handleItemDimensionChange(item.id, field, e.target.value)
                              }
                              disabled={!shipmentItem.enabled}
                              className="w-full rounded-df border border-line px-2 py-1 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50 disabled:bg-slate-50"
                              placeholder="0"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Fee Result */}
              {feeResult && (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2">
                  <p className="text-sm font-semibold text-slate-900">Kết quả tính phí</p>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Phí vận chuyển:</span>
                      <span className="font-semibold text-primary">
                        {formatCurrency(feeResult.fee || 0)}
                      </span>
                    </div>
                    {feeResult.totalFee !== undefined && feeResult.totalFee !== feeResult.fee && (
                      <div className="flex justify-between">
                        <span className="text-slate-600">Tổng phí:</span>
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(feeResult.totalFee)}
                        </span>
                      </div>
                    )}
                    {feeResult.serviceFee !== undefined && (
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>Phí dịch vụ:</span>
                        <span>{formatCurrency(feeResult.serviceFee)}</span>
                      </div>
                    )}
                    {feeResult.insuranceFee !== undefined && (
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>Phí bảo hiểm:</span>
                        <span>{formatCurrency(feeResult.insuranceFee)}</span>
                      </div>
                    )}
                    {feeResult.codFee !== undefined && (
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>Phí thu hộ:</span>
                        <span>{formatCurrency(feeResult.codFee)}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Errors */}
              {errors.length > 0 && (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 space-y-1">
                  {errors.map((err) => (
                    <p key={err}>• {err}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center gap-2 border-t border-line p-4 bg-white">
        <button
          type="button"
          className="flex-1 rounded-[6px] bg-primary py-2.5 text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleSubmit}
          disabled={submitting || loadingConfigs}
        >
          {submitting ? "Đang xử lý..." : "Xác nhận gửi đơn"}
        </button>
        <button
          type="button"
          className="rounded-[6px] border border-primary/30 bg-white px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleCalculateFee}
          disabled={calculatingFee || loadingConfigs || !selectedConfig}
        >
          {calculatingFee ? "Đang tính..." : "Tính phí"}
        </button>
        <button
          type="button"
          className="rounded-[6px] border border-line px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-primary/40"
          onClick={onCancel}
          disabled={submitting || calculatingFee}
        >
          Đóng
        </button>
      </div>
    </div>
  )
})

OrderShipmentForm.displayName = "OrderShipmentForm"

export default OrderShipmentForm

