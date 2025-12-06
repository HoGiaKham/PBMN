"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import type { IntegrationConfig } from "@/features/integration-config"
import { memo, useEffect } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../../../order-form/schemas/order-form.schema"

interface GHNConfigSectionProps {
	selectedConfig: IntegrationConfig | null
	disabled?: boolean
}

/**
 * GHN-specific configuration section cho order form
 * Shops từ backend, service types hard-coded
 */
const GHNConfigSection = memo(({ selectedConfig, disabled = false }: GHNConfigSectionProps) => {
	const { watch, setValue, formState: { errors } } = useFormContext<OrderFormSchema>()

	// Fetch shops từ backend qua hook
	const { shops, loading: loadingShops } = useProviderConfig(selectedConfig)

	// Hard-coded service types
	const serviceTypes = [
		{ service_type_id: 2, short_name: "Hàng nhẹ" },
		{ service_type_id: 5, short_name: "Hàng nặng" },
	]

	const shopId = watch("providerConfig.shopId")
	const serviceTypeId = watch("providerConfig.serviceTypeId")

	// Auto-select first shop khi load xong
	useEffect(() => {
		if (shops.length > 0 && !shopId && !disabled) {
			setValue("providerConfig.shopId", shops[0].id)
		}
	}, [shops, shopId, setValue, disabled])

	// Auto-select default service type
	useEffect(() => {
		if (!serviceTypeId && !disabled) {
			setValue("providerConfig.serviceTypeId", 2)
		}
	}, [serviceTypeId, setValue, disabled])

	return (
		<div className="grid grid-cols-2 gap-4">
			{/* Shop Selection */}
			{shops.length > 0 && (
				<div className="space-y-2">
					<label className="text-xs font-semibold text-slate-600">
						Cửa hàng / Kho
					</label>
					<DefaultSelectDropdown
						options={shops}
						value={shopId || null}
						onChange={(shop) => !disabled && setValue("providerConfig.shopId", shop?.id || "")}
						getLabel={(shop) => shop.name || shop.id}
						getValue={(shop) => shop.id}
						placeholder={loadingShops ? "Đang tải..." : "Chọn cửa hàng/kho"}
						buttonClassName="!py-1.5 !text-xs"
						disabled={loadingShops || disabled}
						allowClear
					/>
					{errors.providerConfig?.shopId && (
						<p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
					)}
				</div>
			)}

			{/* Service Type Selection */}
			{serviceTypes.length > 0 && (
				<div className="space-y-2">
					<label className="text-xs font-semibold text-slate-600">
						Loại dịch vụ
					</label>
					<DefaultSelectDropdown
						options={serviceTypes}
						value={serviceTypeId || null}
						onChange={(st) => !disabled && setValue("providerConfig.serviceTypeId", st?.service_type_id || 2)}
						getLabel={(st) => st.short_name}
						getValue={(st) => st.service_type_id}
						placeholder="Chọn loại dịch vụ"
						buttonClassName="!py-1.5 !text-xs"
						disabled={disabled}
						allowClear
					/>
					{errors.providerConfig?.serviceTypeId && (
						<p className="text-xs text-red-600">{errors.providerConfig.serviceTypeId.message}</p>
					)}
				</div>
			)}
		</div>
	)
})

GHNConfigSection.displayName = "GHNConfigSection"

export default GHNConfigSection

