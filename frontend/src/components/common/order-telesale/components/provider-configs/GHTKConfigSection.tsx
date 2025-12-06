"use client"

import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../../../order-form/schemas/order-form.schema"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { IntegrationConfig } from "@/features/integration-config"

interface GHTKConfigSectionProps {
	selectedConfig: IntegrationConfig | null
	disabled?: boolean
}

/**
 * GHTK-specific configuration section cho order form
 * Có pick address selection
 */
const GHTKConfigSection = memo(({ selectedConfig, disabled = false }: GHTKConfigSectionProps) => {
	const { watch, setValue, formState: { errors } } = useFormContext<OrderFormSchema>()
	const { shops: pickAddresses, loading: loadingAddresses } = useProviderConfig(selectedConfig)

	const pickAddressId = watch("providerConfig.shopId")

	return (
		<div className="space-y-3">
			{/* Pick Address Selection */}
			{pickAddresses.length > 0 && (
				<div className="space-y-2">
					<label className="text-xs font-semibold text-slate-600">Địa chỉ lấy hàng</label>
					<DefaultSelectDropdown
						options={pickAddresses}
						value={pickAddressId || null}
						onChange={(opt) => !disabled && setValue("providerConfig.shopId", opt?.id || "")}
						getLabel={(opt) => opt.name}
						getValue={(opt) => opt.id}
						placeholder={loadingAddresses ? "Đang tải..." : "Chọn địa chỉ lấy hàng"}
						buttonClassName="!py-1.5 !text-xs"
						disabled={loadingAddresses || disabled}
						allowClear
					/>
					{errors.providerConfig?.shopId && (
						<p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
					)}
				</div>
			)}
		</div>
	)
})

GHTKConfigSection.displayName = "GHTKConfigSection"

export default GHTKConfigSection

