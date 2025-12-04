"use client"

import { memo, useEffect } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import { useProviderConfig } from "../../hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

/**
 * GHN-specific configuration section
 * Shops từ backend, service types hard-coded
 */
const GHNConfigSection = memo(() => {
	const { watch, setValue, formState: { errors } } = useFormContext<OrderShipmentFormData>()
	const { selectedConfig } = useOrderShipmentContext()
	
	// Fetch shops từ backend qua hook
	const { shops, loading: loadingShops } = useProviderConfig(selectedConfig)

	// Hard-coded service types
	const serviceTypes = [
		{ service_type_id: 2, short_name: "Hàng nhẹ" },
		{ service_type_id: 5, short_name: "Hàng nặng" },
	]

	const shopId = watch("providerConfig.shopId")
	const serviceTypeId = watch("providerConfig.serviceTypeId")
	const codAmount = watch("codAmount")
	const codFailedAmount = watch("codFailedAmount")

	// Auto-select first shop khi load xong
	useEffect(() => {
		if (shops.length > 0 && !shopId) {
			setValue("providerConfig.shopId", shops[0].id)
		}
	}, [shops, shopId, setValue])

	// Auto-fill pick address khi shop thay đổi
	useEffect(() => {
		if (shopId && shops.length > 0) {
			const selectedShop = shops.find(shop => shop.id === shopId)
			if (selectedShop) {
				console.log("📦 Auto-filling pick address from shop:", selectedShop)
				// Auto-fill pick address từ shop data
				setValue("pick.name", selectedShop.name || "")
				setValue("pick.phone", selectedShop.phone || "")
				setValue("pick.address", selectedShop.address || "")
				
				// GHN shop có districtId và wardId - đây là provider IDs
				// if (selectedShop.districtId) {
				// 	setValue("pick.district", selectedShop.districtId)
				// }
				// if (selectedShop.wardId) {
				// 	setValue("pick.ward", selectedShop.wardId)
				// }
				
				// Note: Province phải được user chọn hoặc backend phải trả về
				// vì không có cách nào derive province từ districtId trực tiếp
			}
		}
	}, [shopId, shops, setValue])

	return (
		<div className="space-y-3">
			<div className="grid grid-cols-2 gap-3">
				{/* Shop Selection */}
				<div className="space-y-1.5">
					<DefaultSelectDropdown
						options={shops}
						label="Chọn cửa hàng"
						value={shopId || null}
						onChange={(shop) => setValue("providerConfig.shopId", shop?.id || "")}
						getLabel={(shop) => `${shop.id} - ${shop.name}`}
						getValue={(shop) => shop.id}
						placeholder={loadingShops ? "Đang tải..." : "Chọn shop GHN"}
						buttonClassName="input-normal"
						disabled={loadingShops || shops.length === 0}
					/>
					{!loadingShops && shops.length === 0 && (
						<p className="text-xs text-slate-500">
							Không tìm thấy shop GHN. Vui lòng kiểm tra token trong cấu hình.
						</p>
					)}
					{errors.providerConfig?.shopId && (
						<p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
					)}
				</div>

				{/* Service Type Selection */}
				<div className="space-y-1.5">
					<DefaultSelectDropdown
						options={serviceTypes}
						label="Loại dịch vụ"
						value={serviceTypeId || null}
						onChange={(serviceType) => setValue("providerConfig.serviceTypeId", serviceType?.service_type_id)}
						getLabel={(serviceType) => serviceType.short_name}
						getValue={(serviceType) => serviceType.service_type_id}
						placeholder="Chọn loại dịch vụ"
						buttonClassName="input-normal"
					/>
					{errors.providerConfig?.serviceTypeId && (
						<p className="text-xs text-red-600">{errors.providerConfig.serviceTypeId.message}</p>
					)}
				</div>
			</div>

			{/* COD Amount Fields */}
			<div className="grid grid-cols-2 gap-3">
				{/* COD Amount */}
				<div className="space-y-1.5">
					<label className="text-xs font-semibold text-slate-600">Số tiền COD</label>
					<input
						type="number"
						value={codAmount}
						onChange={(e) => setValue("codAmount", Number(e.target.value))}
						placeholder="0"
						className="input-normal"
						min="0"
					/>
					{errors.codAmount && (
						<p className="text-xs text-red-600">{errors.codAmount.message}</p>
					)}
				</div>

				{/* COD Failed Amount */}
				<div className="space-y-1.5">
					<label className="text-xs font-semibold text-slate-600">Số tiền COD thất bại</label>
					<input
						type="number"
						value={codFailedAmount}
						onChange={(e) => setValue("codFailedAmount", Number(e.target.value))}
						placeholder="50000"
						className="input-normal"
						min="0"
					/>
					{errors.codFailedAmount && (
						<p className="text-xs text-red-600">{errors.codFailedAmount.message}</p>
					)}
				</div>
			</div>
		</div>
	)
})

GHNConfigSection.displayName = "GHNConfigSection"

export default GHNConfigSection

