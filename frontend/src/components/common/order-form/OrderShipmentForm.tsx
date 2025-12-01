"use client"

import { memo, useMemo, useState, useEffect, useCallback } from "react"
import { useQuery } from "@tanstack/react-query"
import { IntegrationProvider, getProviderName } from "@/lib/shared/enums/integration.enums"
import { ShippingProvider } from "@/lib/shared/enums/order.enums"
import type {
  OrderShipmentFormProps,
  ShipmentFormItem,
  ShipmentItemDimensions,
} from "./types/shipment-form.types"
import { formatCurrency } from "@/lib/server"
import {
  calculateShippingFee,
  getOrderById,
  type CalculateShippingFeeResponse,
} from "@/features/orders/services/order-service"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import PhoneInput from "./components/PhoneInput"
import CurrencyInput from "./components/CurrencyInput"
import { useLocationData } from "./hooks/useLocationData"
import clsx from "clsx"

/**
 * Order Shipment Form
 * Form để tạo vận đơn từ đơn hàng với khả năng chỉnh sửa thông tin
 * Layout single column với các sections: Customer Info, Address, Items, Shipping Config
 */
const OrderShipmentForm = memo(({
  order: initialOrder,
  configs,
  loadingConfigs,
  onSubmit,
  onCancel,
}: OrderShipmentFormProps) => {
  // Fetch order detail nếu items trống
  const { data: fetchedOrder, isLoading: isLoadingOrder } = useQuery({
    queryKey: ["orders", initialOrder?.id, "detail"],
    queryFn: () => getOrderById(initialOrder!.id),
    enabled: !!initialOrder?.id && (!initialOrder?.items || initialOrder.items.length === 0),
    staleTime: 1000 * 60 * 5, // Cache 5 minutes
  })

  const order = useMemo(() => fetchedOrder || initialOrder, [fetchedOrder, initialOrder])
  const orderItems = useMemo(() => order?.items || [], [order?.items])

  // Shipping config state
  const [selectedConfigId, setSelectedConfigId] = useState<string | null>(null)
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null)

  // Editable customer info
  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")

  // Editable shipping address
  const [shippingAddressLine, setShippingAddressLine] = useState("")
  const [shippingProvinceId, setShippingProvinceId] = useState<string | null>(null)
  const [shippingDistrictId, setShippingDistrictId] = useState<string | null>(null)
  const [shippingWardId, setShippingWardId] = useState<string | null>(null)
  const [shippingCountry, setShippingCountry] = useState("VN")

  // Items với dimensions
  const [itemsMap, setItemsMap] = useState<Record<string, ShipmentFormItem>>({})

  // UI state
  const [errors, setErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [calculatingFee, setCalculatingFee] = useState(false)
  const [feeResult, setFeeResult] = useState<CalculateShippingFeeResponse | null>(null)

  const selectedConfig = useMemo(
    () => configs.find((config) => config.id === selectedConfigId),
    [configs, selectedConfigId],
  )

  // Location data hook
  const {
    provinces,
    districts,
    wards,
    isProvincesLoading,
    isDistrictsLoading,
    isWardsLoading,
  } = useLocationData({
    enabled: true,
    provinceId: shippingProvinceId || undefined,
    districtId: shippingDistrictId || undefined,
    onProvinceChange: useCallback(() => {
      setShippingDistrictId(null)
      setShippingWardId(null)
    }, []),
    onDistrictChange: useCallback(() => {
      setShippingWardId(null)
    }, []),
  })

  // Initialize form values từ order
  useEffect(() => {
    if (!order) return

    // Customer info
    setCustomerName(order.customer?.name || "")
    setCustomerPhone(order.customerPhone || "")

    // Shipping address
    setShippingAddressLine(order.shippingAddressLine || order.shippingAddress?.address || "")
    setShippingProvinceId(order.shippingProvinceId || null)
    setShippingDistrictId(order.shippingDistrictId || null)
    setShippingWardId(order.shippingWardId || null)
    setShippingCountry(order.shippingCountry || "VN")

    // Items
    if (orderItems.length > 0) {
      const newItemsMap: Record<string, ShipmentFormItem> = {}
      orderItems.forEach((item) => {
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
    }
  }, [order, orderItems])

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

  const handleItemQuantityChange = (itemId: string, quantity: number) => {
    setItemsMap((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        quantity,
      },
    }))
  }

  const handleItemPriceChange = (itemId: string, price: number) => {
    setItemsMap((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        price,
        total: prev[itemId]?.isGift ? 0 : price * (prev[itemId]?.quantity || 1),
      },
    }))
  }

  const validateForm = (): { valid: boolean; issues: string[] } => {
    const issues: string[] = []

    if (!order) {
      issues.push("Không tìm thấy thông tin đơn hàng.")
      return { valid: false, issues }
    }

    if (!customerName || customerName.trim().length === 0) {
      issues.push("Vui lòng nhập tên khách hàng.")
    }

    if (!customerPhone || customerPhone.trim().length === 0) {
      issues.push("Vui lòng nhập số điện thoại khách hàng.")
    }

    if (!shippingAddressLine || shippingAddressLine.trim().length === 0) {
      issues.push("Vui lòng nhập địa chỉ chi tiết.")
    }

    if (!shippingProvinceId) {
      issues.push("Vui lòng chọn tỉnh/thành phố.")
    }

    if (!shippingDistrictId) {
      issues.push("Vui lòng chọn quận/huyện.")
    }

    if (!shippingWardId) {
      issues.push("Vui lòng chọn phường/xã.")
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
      if (!item.title || item.title.trim().length === 0) {
        issues.push(`Sản phẩm có ID "${item.id}" thiếu tên.`)
      }

      if (!item.quantity || item.quantity <= 0) {
        issues.push(`Sản phẩm "${item.title}" có số lượng không hợp lệ.`)
      }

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

    if (!shippingProvinceId || !shippingDistrictId || !shippingWardId) {
      setErrors(["Vui lòng nhập đầy đủ thông tin địa chỉ giao hàng."])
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
        // Địa chỉ đích từ edited values
        toProvinceId: shippingProvinceId,
        toDistrictId: shippingDistrictId,
        toWardId: shippingWardId,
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
        // Editable fields
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
        shippingAddressLine: shippingAddressLine || undefined,
        shippingProvinceId: shippingProvinceId || undefined,
        shippingDistrictId: shippingDistrictId || undefined,
        shippingWardId: shippingWardId || undefined,
        shippingCountry: shippingCountry || undefined,
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoadingOrder) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-500">
        Đang tải thông tin đơn hàng...
      </div>
    )
  }

  if (!order) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-500">
        Không tìm thấy thông tin đơn hàng
      </div>
    )
  }

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <div className="p-6 space-y-6 max-w-5xl mx-auto">
          {/* Header */}
          <header className="border-b border-line pb-4">
            <p className="text-xs uppercase tracking-wide text-primary font-semibold">
              Tạo vận đơn
            </p>
            <h5 className="text-lg font-semibold text-slate-900">
              Đơn hàng #{order.orderNumber}
            </h5>
          </header>

          {/* Section 1: Customer Information */}
          <section className="space-y-3">
            <h6 className="text-sm font-semibold text-slate-900 border-b border-line pb-2">
              Thông tin khách hàng
            </h6>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Tên khách hàng *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nhập tên khách hàng"
                  className="input-normal"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Số điện thoại *</label>
                <PhoneInput
                  value={customerPhone}
                  onChange={setCustomerPhone}
                  placeholder="Số điện thoại"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Shipping Address */}
          <section className="space-y-3">
            <h6 className="text-sm font-semibold text-slate-900 border-b border-line pb-2">
              Địa chỉ giao hàng
            </h6>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Địa chỉ chi tiết *</label>
                <input
                  type="text"
                  value={shippingAddressLine}
                  onChange={(e) => setShippingAddressLine(e.target.value)}
                  placeholder="Số nhà, tên đường..."
                  className="input-normal"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">Tỉnh/Thành phố *</label>
                  <DefaultSelectDropdown
                    options={provinces}
                    value={shippingProvinceId || null}
                    onChange={(opt) => setShippingProvinceId(opt?.id || null)}
                    getLabel={(opt) => opt.name}
                    getValue={(opt) => opt.id}
                    placeholder={isProvincesLoading ? "Đang tải..." : "Chọn tỉnh/thành phố"}
                    buttonClassName="input-normal"
                    disabled={isProvincesLoading}
                    allowClear
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">Quận/Huyện *</label>
                  <DefaultSelectDropdown
                    options={districts}
                    value={shippingDistrictId || null}
                    onChange={(opt) => setShippingDistrictId(opt?.id || null)}
                    getLabel={(opt) => opt.name}
                    getValue={(opt) => opt.id}
                    placeholder={
                      !shippingProvinceId
                        ? "Chọn tỉnh trước"
                        : isDistrictsLoading
                          ? "Đang tải..."
                          : "Chọn quận/huyện"
                    }
                    buttonClassName="input-normal"
                    disabled={!shippingProvinceId || isDistrictsLoading}
                    allowClear
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">Phường/Xã *</label>
                  <DefaultSelectDropdown
                    options={wards}
                    value={shippingWardId || null}
                    onChange={(opt) => setShippingWardId(opt?.id || null)}
                    getLabel={(opt) => opt.name}
                    getValue={(opt) => opt.id}
                    placeholder={
                      !shippingDistrictId
                        ? "Chọn quận trước"
                        : isWardsLoading
                          ? "Đang tải..."
                          : "Chọn phường/xã"
                    }
                    buttonClassName="input-normal"
                    disabled={!shippingDistrictId || isWardsLoading}
                    allowClear
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">Quốc gia</label>
                <input
                  type="text"
                  value={shippingCountry}
                  onChange={(e) => setShippingCountry(e.target.value)}
                  placeholder="VN"
                  className="input-normal"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Order Items */}
          <section className="space-y-3">
            <h6 className="text-sm font-semibold text-slate-900 border-b border-line pb-2">
              Sản phẩm trong đơn hàng
            </h6>
            {orderItems.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                Đơn hàng chưa có sản phẩm
              </div>
            ) : (
              <div className="space-y-3">
                {orderItems.map((item) => {
                  const shipmentItem = itemsMap[item.id]
                  if (!shipmentItem) return null

                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-line p-4 space-y-3 bg-slate-50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <input
                              type="text"
                              value={shipmentItem.title}
                              onChange={(e) =>
                                setItemsMap((prev) => ({
                                  ...prev,
                                  [item.id]: { ...prev[item.id], title: e.target.value },
                                }))
                              }
                              className="text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-line focus:border-primary focus:outline-none px-1 py-0.5"
                              placeholder="Tên sản phẩm"
                            />
                          </div>
                          {shipmentItem.sku && (
                            <p className="text-xs text-slate-500 mt-1">SKU: {shipmentItem.sku}</p>
                          )}
                        </div>
                        <ToggleSwitch
                          checked={shipmentItem.enabled}
                          onChange={(enabled) => handleItemToggle(item.id, enabled)}
                        />
                      </div>

                      {/* Quantity & Price */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-600">Số lượng *</label>
                          <input
                            type="number"
                            min="1"
                            value={shipmentItem.quantity}
                            onChange={(e) => handleItemQuantityChange(item.id, Number(e.target.value))}
                            disabled={!shipmentItem.enabled}
                            className="input-normal"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-600">Đơn giá *</label>
                          <CurrencyInput
                            value={shipmentItem.price}
                            onChange={(val) => handleItemPriceChange(item.id, val)}
                            disabled={!shipmentItem.enabled}
                            placeholder="0"
                          />
                        </div>
                      </div>

                      {/* Dimensions */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {(["weight", "length", "width", "height"] as const).map((field) => (
                          <label key={field} className="text-xs text-slate-600 space-y-1">
                            {field === "weight"
                              ? "Cân nặng (gram) *"
                              : field === "length"
                                ? "Chiều dài (cm) *"
                                : field === "width"
                                  ? "Chiều rộng (cm) *"
                                  : "Chiều cao (cm) *"}
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={shipmentItem.dimensions[field]}
                              onChange={(e) => handleItemDimensionChange(item.id, field, e.target.value)}
                              disabled={!shipmentItem.enabled}
                              className="w-full rounded-df border border-line px-2 py-1.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:opacity-50 disabled:bg-slate-50"
                              placeholder="0"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Section 4: Shipping Configuration */}
          <section className="space-y-3">
            <h6 className="text-sm font-semibold text-slate-900 border-b border-line pb-2">
              Cấu hình vận chuyển
            </h6>
            <div className="space-y-4">
              {/* Config Selection */}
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
                          "px-4 py-2 rounded-lg border text-left transition text-sm",
                          selectedConfigId === config.id
                            ? "border-primary bg-primary/5"
                            : "border-line hover:border-primary/30",
                        )}
                      >
                        <p className="font-semibold text-slate-900">{config.name}</p>
                        <p className="text-xs text-slate-500">{getProviderName(config.provider)}</p>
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
                              ? "border-primary text-primary bg-primary/5"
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
            </div>
          </section>

          {/* Errors */}
          {errors.length > 0 && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700 space-y-1">
              {errors.map((err, index) => (
                <p key={index}>• {err}</p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center gap-2 border-t border-line p-4 bg-white">
        <button
          type="button"
          className="flex-1 rounded-[6px] bg-primary py-2.5 text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleSubmit}
          disabled={submitting || loadingConfigs || isLoadingOrder}
        >
          {submitting ? "Đang xử lý..." : "Xác nhận gửi đơn"}
        </button>
        <button
          type="button"
          className="rounded-[6px] border border-primary/30 bg-white px-4 py-2.5 text-sm font-semibold text-primary hover:bg-primary/5 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleCalculateFee}
          disabled={calculatingFee || loadingConfigs || isLoadingOrder || !selectedConfig}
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