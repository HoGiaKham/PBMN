"use client"

import { memo, useMemo, useEffect, useRef } from "react"
import { useFormContext } from "react-hook-form"
import { IntegrationProvider, getProviderName } from "@/lib/shared/enums/integration.enums"
import { ShippingProvider, ShippingProviderNameMap } from "@/lib/shared/enums/order.enums"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import { formatCurrency } from "@/lib/server"
import clsx from "clsx"
import { GHNConfigSection, GHTKConfigSection, VTPConfigSection } from "../provider-configs"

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

  // Lấy shipment status và shippingProvider từ context
  const shipmentStatus = order?.currentShipment?.status
  const shippingProvider = order?.currentShipment?.shippingProvider
  const isDraftStatus = shipmentStatus === "draft"
  const canUpdateProvider = !isUpdateMode || isDraftStatus
  
  // INTERNAL được xác định bởi shippingProvider từ order, không phải configId
  // Nếu là INTERNAL thì không được có configId
  const isInternalSelected = shippingProvider === ShippingProvider.INTERNAL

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
    return [...configs].sort((a, b) => a.provider.localeCompare(b.provider))
  }, [configs])

  return (
    <section className="p-4 space-y-3 border-b border-line">
      <div className="space-y-4">
        {/* Config Selection - Readonly when update mode và không phải DRAFT */}
        <div>
          {isUpdateMode && selectedConfig && !isDraftStatus ? (
            // Update mode (không phải DRAFT): Hiển thị config đã chọn (readonly)
            <div className="bg-slate-50 border border-slate-200 rounded p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Đơn vị vận chuyển đã chọn</p>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-semibold text-slate-900">
                      {selectedConfig.name || `Config ${selectedConfig.id.slice(0, 8)}`}
                    </span>
                    <span className="text-[0.65rem] text-slate-500 uppercase tracking-wide">
                      {getProviderName(selectedConfig.provider)}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
                  Đã cố định
                </div>
              </div>
            </div>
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
                  setValue("configId", "")
                  setValue("shippingProvider", ShippingProvider.INTERNAL)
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
                    setValue("shippingProvider", undefined)
                  }}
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
                        configId === config.id && !isInternalSelected ? "text-primary" : "text-slate-700",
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
          {errors.configId && <p className="text-xs text-red-600">{errors.configId.message}</p>}
        </div>

        {/* Provider-specific Configuration - chỉ hiển thị khi không phải INTERNAL */}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.GHN && <GHNConfigSection />}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.GHTK && <GHTKConfigSection />}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.VIETTEL_POST && <VTPConfigSection />}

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
