"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import type { IntegrationConfig } from "@/features/integration-config"
import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../../../order-form/schemas/order-form.schema"

interface VTPConfigSectionProps {
	selectedConfig: IntegrationConfig | null
	disabled?: boolean
}

/**
 * ViettelPost-specific configuration section cho order form
 * Chọn inventory (kho/bưu cục)
 */
const VTPConfigSection = memo(({ selectedConfig, disabled = false }: VTPConfigSectionProps) => {
	const { watch, setValue, formState: { errors } } = useFormContext<OrderFormSchema>()
	const { inventories, loading: loadingInventories } = useProviderConfig(selectedConfig)

	const inventoryId = watch("providerConfig.shopId") // Dùng shopId để lưu inventoryId

	return (
		<div className="grid grid-cols-2 gap-4">
			{/* Inventory Selection */}
			<div className="space-y-2">
				{loadingInventories ? (
					<>
						<label className="text-xs font-semibold text-slate-600">Địa chỉ lấy hàng</label>
						<div className="h-10 bg-slate-200 rounded animate-pulse" />
					</>
				) : inventories.length > 0 ? (
					<DefaultSelectDropdown
						label="Địa chỉ lấy hàng"
						options={inventories}
						value={inventoryId || null}
						onChange={(opt) => !disabled && setValue("providerConfig.shopId", opt?.id || "")}
						getLabel={(opt) => opt.name}
						getValue={(opt) => opt.id}
						placeholder="Chọn địa chỉ lấy hàng"
						buttonClassName="!py-1.5 !text-xs"
						disabled={disabled}
						allowClear
					/>
				) : null}
				{errors.providerConfig?.shopId && (
					<p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
				)}
			</div>
			{/* Empty column for consistent layout */}
			<div></div>
		</div>
	)
})

VTPConfigSection.displayName = "VTPConfigSection"

export default VTPConfigSection

