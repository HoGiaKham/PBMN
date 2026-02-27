"use client"

import { formatCurrency } from "@/lib/server"
import {
  IntegrationProvider,
  getProviderName,
  getShippingProvider,
} from "@/lib/shared/enums/integration.enums"
import { ShippingProvider, ShippingProviderNameMap } from "@/lib/shared/enums/order.enums"
import clsx from "clsx"
import { memo, useEffect, useMemo, useRef } from "react"
import { useFormContext } from "react-hook-form"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { GHNConfigSection, GHTKConfigSection, VTPConfigSection } from "../provider-configs"
import SelectedShippingProviderDisplay from "./SelectedShippingProviderDisplay"
import { useWarehousesQuery } from "@/features/inventory/queries/useWarehousesQuery"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { WarehouseStatus } from "@/features/inventory/types/warehouse.types"

/**
 * Section quản lý shipping config và shops
 */
const ShippingConfigSection = memo(() => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<OrderShipmentFormData>()
  const { configs, loadingConfigs, selectedConfig, feeResult, isUpdateMode, order } =
    useOrderShipmentContext()

  const configId = watch("configId")
  const shippingProviderFormValue = watch("shippingProvider")
  const warehouseId = watch("warehouseId")
  const savedWarehouseId = (order?.currentShipment?.metadata as any)?.warehouseId;

  useEffect(() => {
    if (savedWarehouseId && !warehouseId) {
      setValue("warehouseId", savedWarehouseId, { shouldValidate: true });
    }
  }, [savedWarehouseId, warehouseId, setValue]);
  const { data: warehouseData, isLoading: loadingWarehouses } = useWarehousesQuery({
    page: 1,
    limit: 100,
    status: WarehouseStatus.ACTIVE,
  })

  const warehouseOptions = useMemo(() => 
    warehouseData?.data?.map((w: any) => ({ label: w.name, value: w.id })) || [], 
  [warehouseData])

  // Lấy shipment status và shippingProvider từ context
  const shipmentStatus = order?.currentShipment?.status
  const shippingProviderFromOrder = order?.currentShipment?.shippingProvider
  const isDraftStatus = shipmentStatus === "draft"
  const canUpdateProvider = !isUpdateMode || isDraftStatus

  // INTERNAL được xác định bởi shippingProvider từ form (ưu tiên) hoặc từ order context
  // Nếu là INTERNAL thì không được có configId
  const isInternalSelected =
    shippingProviderFormValue === ShippingProvider.INTERNAL ||
    (!shippingProviderFormValue && shippingProviderFromOrder === ShippingProvider.INTERNAL)

  // Đảm bảo nếu là INTERNAL thì không có configId (clear nếu có)
  useEffect(() => {
    if (isInternalSelected && configId && configId !== "") {
      setValue("configId", "")
    }
  }, [isInternalSelected, configId, setValue])

  // Track configId đã xử lý để chỉ reset khi user thay đổi config (không phải lần đầu load)
  const previousConfigIdRef = useRef<string | null>(null)

  // Auto-reset providerConfig khi configId thay đổi (chỉ khi user thay đổi, không phải lần đầu load)
  useEffect(() => {
    if (canUpdateProvider && configId && selectedConfig) {
      // Chỉ reset khi configId thực sự thay đổi (không phải lần đầu tiên set từ metadata)
      if (previousConfigIdRef.current !== null && previousConfigIdRef.current !== configId) {
        // User đã thay đổi config, reset shopId
        setValue("providerConfig.shopId", "")
      }
      previousConfigIdRef.current = configId
    } else if (!configId) {
      // Reset khi configId bị clear
      previousConfigIdRef.current = null
    }
  }, [configId, selectedConfig, canUpdateProvider, setValue])

  // Sort configs by provider để các config cùng provider render gần nhau
  const sortedConfigs = useMemo(() => {
    return configs
  }, [configs])

  const showSelectedConfig = useMemo(() => {
    return isUpdateMode && !isDraftStatus
  }, [isUpdateMode, isDraftStatus])

  return (
    <section className="p-4 space-y-3 border-b border-line">
      <div className="bg-slate-50 p-3 rounded border border-line mb-3">
          <label className="text-sm font-medium text-slate-700 mb-1 block">
              Kho xuất hàng <span className="text-red-500">*</span>
          </label>
          {loadingWarehouses ? (
              <div className="text-xs text-slate-500">Đang tải danh sách kho...</div>
          ) : (
              <DefaultSelectDropdown 
                  options={warehouseOptions}
                  value={warehouseId}
                  onChange={(opt) => setValue("warehouseId", opt?.value || "", { shouldValidate: true })}
                  getLabel={(opt) => opt.label}
                  getValue={(opt) => opt.value}
                  placeholder="-- Chọn kho xuất hàng --"
                  buttonClassName="w-full bg-white"
                  disabled={!canUpdateProvider}
              />
          )}
          {errors.warehouseId && (
            <p className="text-xs text-red-600 mt-1">{errors.warehouseId.message}</p>
          )}
      </div>
      <div className="space-y-4">
        {/* Config Selection - Readonly when update mode và không phải DRAFT */}
        <div>
          {showSelectedConfig && (isInternalSelected || selectedConfig) ? (
            <SelectedShippingProviderDisplay
              shippingProvider={shippingProviderFormValue || shippingProviderFromOrder || undefined}
              selectedConfig={selectedConfig}
            />
          ) : loadingConfigs ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <div className="h-4 w-24 bg-slate-200 rounded animate-pulse" />
                  <div className="flex flex-wrap gap-2">
                    {[1, 2, 3].map((j) => (
                      <div key={j} className="h-10 w-32 bg-slate-200 rounded animate-pulse" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : configs.length === 0 ? (
            <p className="text-sm text-slate-500">
              Chưa có cấu hình vận chuyển hoạt động. Vui lòng thêm trong mục Tích hợp.
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {/* INTERNAL option - luôn hiển thị đầu tiên */}
              <button
                type="button"
                onClick={() => {
                  setValue("configId", "", { shouldValidate: true })
                  setValue("shippingProvider", ShippingProvider.INTERNAL, { shouldValidate: true })
                }}
                className={clsx(
                  "px-4 py-2.5 rounded-sm border text-left transition min-w-[140px]",
                  isInternalSelected
                    ? "border-primary bg-primary/5"
                    : "border-line hover:border-primary/30",
                )}
              >
                <div className="flex flex-col gap-0.5">
                  <span
                    className={clsx(
                      "text-[0.8rem] font-semibold leading-tight",
                      isInternalSelected ? "text-primary" : "text-slate-700",
                    )}
                  >
                    {ShippingProviderNameMap[ShippingProvider.INTERNAL]}
                  </span>
                  <span className="text-[0.65rem] text-slate-500 uppercase tracking-wide">
                    Nội bộ
                  </span>
                </div>
              </button>

              {/* External providers */}
              {sortedConfigs.map((config) => (
                <button
                  key={config.id}
                  type="button"
                  onClick={() => {
                    setValue("configId", config.id)
                    setValue("shippingProvider", getShippingProvider(config.provider))
                  }}
                  disabled={!isDraftStatus}
                  className={clsx(
                    "px-4 py-2.5 rounded-sm border text-left transition min-w-[140px]",
                    configId === config.id && !isInternalSelected
                      ? "border-primary bg-primary/5"
                      : "border-line hover:border-primary/30",
                  )}
                >
                  <div className="flex flex-col gap-0.5">
                    <span
                      className={clsx(
                        "text-[0.8rem] font-semibold leading-tight",
                        configId === config.id && !isInternalSelected
                          ? "text-primary"
                          : "text-slate-700",
                      )}
                    >
                      {config.name || `Config ${config.id.slice(0, 8)}`}
                    </span>
                    <span className="text-[0.65rem] text-slate-500 uppercase tracking-wide">
                      {getProviderName(config.provider)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
          {errors.configId && (
            <p className="mt-2 text-xs text-red-600">{errors.configId.message}</p>
          )}
        </div>

        {/* COD Amount Fields - Chung cho tất cả providers */}
        <div className="grid grid-cols-2 gap-3">
          {/* COD Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Số tiền COD</label>
            <input
              type="number"
              value={watch("codAmount") || 0}
              onChange={(e) => setValue("codAmount", Number(e.target.value) || 0)}
              placeholder="0"
              className="input-normal"
              min="0"
            />
            {errors.codAmount && <p className="text-xs text-red-600">{errors.codAmount.message}</p>}
          </div>

          {/* COD Failed Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Số tiền COD thất bại</label>
            <input
              type="number"
              value={watch("codFailedAmount") || 50000}
              onChange={(e) => setValue("codFailedAmount", Number(e.target.value) || 50000)}
              placeholder="50000"
              className="input-normal"
              min="0"
            />
            {errors.codFailedAmount && (
              <p className="text-xs text-red-600">{errors.codFailedAmount.message}</p>
            )}
          </div>
        </div>

        {/* Provider-specific Configuration - chỉ hiển thị khi không phải INTERNAL */}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.GHN && (
          <GHNConfigSection />
        )}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.GHTK && (
          <GHTKConfigSection />
        )}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.VIETTEL_POST && (
          <VTPConfigSection />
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
  )
})

ShippingConfigSection.displayName = "ShippingConfigSection"

export default ShippingConfigSection
