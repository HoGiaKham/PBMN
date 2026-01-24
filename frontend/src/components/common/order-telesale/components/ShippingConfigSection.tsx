"use client"

import { memo, useMemo, useRef, useState } from "react"
import { useFormContext } from "react-hook-form"
import { IntegrationProvider, getProviderName } from "@/lib/shared/enums/integration.enums"
import { ShippingProvider, ShippingProviderNameMap } from "@/lib/shared/enums/order.enums"
import clsx from "clsx"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import { GHNConfigSection, GHTKConfigSection, VTPConfigSection } from "./provider-configs"
import type { IntegrationConfig } from "@/features/integration-config"
import type { ProviderMappingResult } from "@/features/address"
import { LuChevronDown, LuChevronUp, LuCircleCheck, LuCircleX } from "react-icons/lu"

interface ShippingConfigSectionProps {
  configs: IntegrationConfig[]
  isLoading: boolean
  providerMappings: Record<string, ProviderMappingResult>
  isCheckingMappings: boolean
  hasAddressSelected: boolean
  disabled?: boolean
}

/**
 * Component hiển thị shipping config selector với mapping status và các cấu hình (shops, serviceTypes)
 * Sử dụng react-hook-form để quản lý state
 */
export const ShippingConfigSection = memo(
  ({
    configs,
    isLoading,
    providerMappings,
    isCheckingMappings,
    hasAddressSelected,
    disabled = false,
  }: ShippingConfigSectionProps) => {
    const {
      watch,
      setValue,
      formState: { errors },
    } = useFormContext<OrderFormSchema>()

    const shippingProvider = watch("shippingProvider")
    const shippingConfigId = watch("shippingConfigId")
    const prevProviderRef = useRef<ShippingProvider | null>(null)
    const [isExpanded, setIsExpanded] = useState(false)

    // Tìm config đã chọn
    const selectedConfig = useMemo(() => {
      return configs.find((c) => c.id === shippingConfigId) || null
    }, [configs, shippingConfigId])

    // Check xem có đang chọn INTERNAL không
    const isInternalSelected = shippingProvider === ShippingProvider.INTERNAL

    // Row đầu tiên luôn chỉ hiển thị 2 config đầu tiên
    // Row thứ hai (khi expanded) hiển thị các config còn lại
    const hasMoreConfigs = configs.length > 2

    const handleConfigChange = (configId: string) => {
      if (!disabled) {
        const config = configs.find((c) => c.id === configId)
        if (!config) return

        // Map IntegrationProvider to ShippingProvider
        const providerMap: Record<string, ShippingProvider> = {
          [IntegrationProvider.GHN]: ShippingProvider.GHN,
          [IntegrationProvider.GHTK]: ShippingProvider.GHTK,
          [IntegrationProvider.VIETTEL_POST]: ShippingProvider.VIETTEL_POST,
          [IntegrationProvider.SPX]: ShippingProvider.SPX,
        }
        const newProvider = providerMap[config.provider] || ShippingProvider.GHN

        // Chỉ clear khi provider thực sự thay đổi (không phải lần đầu set)
        if (prevProviderRef.current && prevProviderRef.current !== newProvider) {
          // Clear các giá trị cũ của providerConfig khi chọn provider mới
          setValue("providerConfig.shopId", "")
        }

        // Set provider và configId
        setValue("shippingProvider", newProvider)
        setValue("shippingConfigId", configId)
        prevProviderRef.current = newProvider
      }
    }

    const handleInternalSelect = () => {
      if (!disabled) {
        setValue("shippingProvider", ShippingProvider.INTERNAL)
        setValue("shippingConfigId", "")
        setValue("providerConfig.shopId", "")
        prevProviderRef.current = ShippingProvider.INTERNAL
      }
    }

    const renderConfigButton = (config: IntegrationConfig) => {
      const isSelected = !isInternalSelected && shippingConfigId === config.id
      return (
        <button
          key={config.id}
          type="button"
          onClick={() => !disabled && handleConfigChange(config.id)}
          disabled={disabled}
          className={clsx(
            "px-4 py-2.5 rounded-df border text-left transition min-w-[140px] w-full bg-white",
            isSelected ? "border-primary bg-primary/5" : "border-line hover:border-primary/30",
            disabled && "opacity-50 cursor-not-allowed",
          )}
        >
          <div className="flex flex-col gap-0.5">
            <span
              className={clsx(
                "text-[0.8rem] font-semibold leading-tight",
                isSelected ? "text-primary" : "text-slate-700",
              )}
            >
              {config.name || `Config ${config.id.slice(0, 8)}`}
            </span>
            <span className="text-[0.65rem] mt-1 text-slate-500 uppercase tracking-wide">
              {getProviderName(config.provider)}
            </span>
            {hasAddressSelected && providerMappings && (
              <div className="flex items-center gap-1 mt-0.5">
                {isCheckingMappings ? (
                  <span className="text-[0.6rem] text-slate-400">Đang kiểm tra...</span>
                ) : (
                  <>
                    {providerMappings[config.provider]?.hasMapping ? (
                      <>
                        <LuCircleCheck className="w-3 h-3 text-green-800 shrink-0" />
                        <span className="text-[0.6rem] text-green-800 font-semibold">
                          Có địa chỉ
                        </span>
                      </>
                    ) : (
                      <>
                        <LuCircleX className="w-3 h-3 text-red-800 shrink-0" />
                        <span className="text-[0.6rem] text-red-800 font-semibold">
                          Không có địa chỉ
                        </span>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </button>
      )
    }

    return (
      <div className="border-b border-line p-2.5 bg-slate-50 rounded-tr-md space-y-4">
        <div className="space-y-2">
          {/* INTERNAL và External providers */}
          <div className="space-y-2">
            {/* Row đầu tiên: INTERNAL + 2 config đầu tiên */}
            <div className="grid grid-cols-4 gap-2">
              {/* INTERNAL option - luôn hiển thị đầu tiên */}
              <button
                type="button"
                onClick={handleInternalSelect}
                disabled={disabled}
                className={clsx(
                  "px-4 py-2.5 rounded-df border text-left transition bg-white",
                  isInternalSelected
                    ? "border-primary bg-primary/5"
                    : "border-line hover:border-primary/30",
                  disabled && "opacity-50 cursor-not-allowed",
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
                  <span className="text-[0.65rem] mt-1 text-slate-500 uppercase tracking-wide">
                    Nội bộ
                  </span>
                </div>
              </button>

              {/* External providers - luôn chỉ hiển thị 2 config đầu tiên trong row đầu tiên */}
              {isLoading ? (
                <>
                  <div className="h-10 w-full bg-slate-200 rounded animate-pulse" />
                  <div className="h-10 w-full bg-slate-200 rounded animate-pulse" />
                </>
              ) : configs.length === 0 ? (
                <div className="col-span-3 text-sm text-slate-500">
                  Chưa có cấu hình vận chuyển hoạt động. Vui lòng thêm trong mục Tích hợp.
                </div>
              ) : (
                configs.slice(0, 2).map(renderConfigButton)
              )}
            </div>

            {/* Row thứ hai trở đi: các config còn lại (chỉ hiển thị khi expanded) */}
            {isExpanded && configs.length > 2 && (
              <div className="grid grid-cols-4 gap-2">
                {configs.slice(2).map(renderConfigButton)}
              </div>
            )}

            {/* Nút mở rộng/thu gọn */}
            {hasMoreConfigs && (
              <div className="flex justify-start">
                <button
                  type="button"
                  onClick={() => setIsExpanded(!isExpanded)}
                  disabled={disabled}
                  className={clsx(
                    "flex items-center gap-1 px-2 py-1 text-xs text-slate-600 hover:text-primary transition",
                    disabled && "opacity-50 cursor-not-allowed",
                  )}
                >
                  {isExpanded ? (
                    <>
                      <span>Thu gọn</span>
                      <LuChevronUp className="w-3 h-3" />
                    </>
                  ) : (
                    <>
                      <span>Xem thêm ({configs.length - 2} đơn vị)</span>
                      <LuChevronDown className="w-3 h-3" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {errors.shippingProvider && (
          <p className="text-xs text-red-600">{errors.shippingProvider.message}</p>
        )}
        {errors.shippingConfigId && (
          <p className="text-xs text-red-600">{errors.shippingConfigId.message}</p>
        )}

        {/* Provider-specific Configuration - chỉ hiển thị khi không phải INTERNAL */}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.GHN && (
          <GHNConfigSection selectedConfig={selectedConfig} disabled={disabled} />
        )}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.GHTK && (
          <GHTKConfigSection selectedConfig={selectedConfig} disabled={disabled} />
        )}
        {!isInternalSelected && selectedConfig?.provider === IntegrationProvider.VIETTEL_POST && (
          <VTPConfigSection selectedConfig={selectedConfig} disabled={disabled} />
        )}
      </div>
    )
  },
)

ShippingConfigSection.displayName = "ShippingConfigSection"
