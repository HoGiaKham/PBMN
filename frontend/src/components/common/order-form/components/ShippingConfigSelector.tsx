"use client"

import { memo } from "react"
import { getProviderName } from "@/lib/shared/enums/integration.enums"
import type { IntegrationConfig } from "@/features/integration-config"
import type { ProviderMappingResult } from "@/features/address"
import { LuCircleCheck, LuCircleX } from "react-icons/lu"
import clsx from "clsx"

interface ShippingConfigSelectorProps {
  configs: IntegrationConfig[]
  selectedConfigId: string | null
  onSelectConfig: (configId: string) => void
  isLoading?: boolean
  // Optional: mapping status để hiển thị trong button
  providerMappings?: Record<string, ProviderMappingResult>
  isCheckingMappings?: boolean
  hasAddressSelected?: boolean
}

/**
 * Component để chọn shipping config
 * Tách từ ShippingConfigSection để dùng trong order form
 */
export const ShippingConfigSelector = memo(
  ({
    configs,
    selectedConfigId,
    onSelectConfig,
    isLoading = false,
    providerMappings,
    isCheckingMappings = false,
    hasAddressSelected = false,
  }: ShippingConfigSelectorProps) => {
    // Sort configs by provider để các config cùng provider render gần nhau
    const sortedConfigs = [...configs].sort((a, b) => a.provider.localeCompare(b.provider))

    if (isLoading) {
      return (
        <div className="space-y-2">
          <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 w-32 bg-slate-200 rounded animate-pulse" />
            ))}
          </div>
        </div>
      )
    }

    if (configs.length === 0) {
      return (
        <p className="text-sm text-slate-500">
          Chưa có cấu hình vận chuyển hoạt động. Vui lòng thêm trong mục Tích hợp.
        </p>
      )
    }

    return (
      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-2">
          {sortedConfigs.map((config) => (
            <button
              key={config.id}
              type="button"
              onClick={() => onSelectConfig(config.id)}
              className={clsx(
                "px-4 py-2.5 rounded-df border text-left transition min-w-[140px] bg-white",
                selectedConfigId === config.id
                  ? "border-primary bg-primary/5"
                  : "border-line hover:border-primary/30",
              )}
            >
              <div className="flex flex-col gap-0.5">
                <span
                  className={clsx(
                    "text-[0.8rem] font-semibold leading-tight",
                    selectedConfigId === config.id ? "text-primary" : "text-slate-700",
                  )}
                >
                  {config.name || `Config ${config.id.slice(0, 8)}`}
                </span>
                <span className="text-[0.65rem] mt-1 text-slate-500 uppercase tracking-wide">
                  {getProviderName(config.provider)}
                </span>
                {/* Mapping status - hiển thị nếu có address được chọn */}
                {hasAddressSelected && providerMappings && (
                  <div className="flex items-center gap-1 mt-0.5">
                    {isCheckingMappings ? (
                      <span className="text-[0.6rem] text-slate-400">Đang kiểm tra...</span>
                    ) : (
                      <>
                        {providerMappings[config.provider]?.hasMapping ? (
                          <>
                            <LuCircleCheck className="w-3 h-3 text-green-600 shrink-0" />
                            <span className="text-[0.6rem] text-green-600 font-semibold">
                              Có địa chỉ
                            </span>
                          </>
                        ) : (
                          <>
                            <LuCircleX className="w-3 h-3 text-red-600 shrink-0" />
                            <span className="text-[0.6rem] text-red-600 font-semibold">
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
          ))}
        </div>
      </div>
    )
  },
)

ShippingConfigSelector.displayName = "ShippingConfigSelector"
