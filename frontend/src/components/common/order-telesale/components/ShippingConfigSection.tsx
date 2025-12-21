"use client"

import { memo, useMemo, useRef } from "react"
import { useFormContext } from "react-hook-form"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import { ShippingProvider, ShippingProviderNameMap } from "@/lib/shared/enums/order.enums"
import clsx from "clsx"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import { ShippingConfigSelector } from "./ShippingConfigSelector"
import { GHNConfigSection, GHTKConfigSection, VTPConfigSection } from "./provider-configs"
import type { IntegrationConfig } from "@/features/integration-config"
import type { ProviderMappingResult } from "@/features/address"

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

    // Tìm config đã chọn
    const selectedConfig = useMemo(() => {
      return configs.find((c) => c.id === shippingConfigId) || null
    }, [configs, shippingConfigId])

    // Check xem có đang chọn INTERNAL không
    const isInternalSelected = shippingProvider === ShippingProvider.INTERNAL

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

    return (
      <div className="border-b border-line p-2.5 bg-slate-50 rounded-tr-md space-y-4">
        <div className="space-y-2">
          {/* INTERNAL và External providers cùng hàng với grid-4 */}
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

            {/* External providers */}
            {configs.length > 0 && (
              <ShippingConfigSelector
                configs={configs}
                selectedConfigId={isInternalSelected ? null : shippingConfigId || null}
                onSelectConfig={handleConfigChange}
                isLoading={isLoading}
                providerMappings={providerMappings}
                isCheckingMappings={isCheckingMappings}
                hasAddressSelected={hasAddressSelected}
                disabled={disabled}
              />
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
