"use client"

import { useTelesalesTasks } from "@/app/(private)/(telesale)/telesale/contexts/TelesalesTasksContext"
import { showErrorToast, showSuccessToast } from "@/components/common/ToastMessage"
import type { Order } from "@/features/orders"
import { ORDER_STATUS_CONFIG, PaymentMethodOptions } from "@/features/orders"
import { formatCreateOrderDto, formatUpdateOrderDto } from "@/features/orders"
import { lookupCustomer } from "@/features/customers"
import { TelesalesTask } from "@/features/telesales/types"
import { formatCurrency } from "@/lib/server"
import { OrderType, PaymentMethod, ShippingMethod } from "@/lib/shared/enums/order.enums"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { memo, useEffect, useMemo, useState, useCallback } from "react"
import { useOrderForm } from "./hooks/useOrderForm"
import { CustomerInfoSection } from "./components/CustomerInfoSection"
import { OrderProductsSection } from "./components/OrderProductsSection"
import { TelesaleShippingConfigSection } from "./components/TelesaleShippingConfigSection"
import { checkAddressMappings, type ProviderMappingResult } from "@/features/address"
import { createOrder, updateOrder } from "@/features/orders/services/order.service"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import CurrencyInput from "../form/CurrencyInput"

interface TelesaleOrderFormProps {
	/** Telesales task */
	task: TelesalesTask
	/** Order hiện tại (nếu đang edit) */
	order?: Order | null
	/** Callback khi submit thành công */
	onSuccess?: (order: Order) => void
	/** Callback khi cancel */
	onCancel?: () => void
	/** Available products list từ flow */
	availableProducts: Array<{
		id: string
		name: string
		price?: number
		unit?: string
		category?: { name: string }
	}>
}

/**
 * Order form cho telesales
 * Giao diện giống OrderForm nhưng có thêm logic đặc biệt cho telesales
 */
const TelesaleOrderForm = memo(({
	task,
	order,
	onSuccess,
	onCancel,
	availableProducts,
}: TelesaleOrderFormProps) => {
	const { updateTask, integrationConfigs, isLoadingIntegrationConfigs } = useTelesalesTasks()
	const [isLookingUpCustomer, setIsLookingUpCustomer] = useState(false)
	const [lookupCustomers, setLookupCustomers] = useState<Array<{ id: string; name?: string; phones?: any[] }>>([])
	const [showCustomerSelector, setShowCustomerSelector] = useState(false)
	const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
	const [selectedShippingConfigId, setSelectedShippingConfigId] = useState<string | null>(null)
	const [selectedShopId, setSelectedShopId] = useState<string | null>(null)
	const [selectedServiceTypeId, setSelectedServiceTypeId] = useState<number | null>(null)
	const [providerMappings, setProviderMappings] = useState<Record<string, ProviderMappingResult>>({})
	const [isCheckingMappings, setIsCheckingMappings] = useState(false)

	const taskPhoneVariants = useMemo(
		() => flattenPhoneNumberVariants(task.phones),
		[task.phones],
	)

	const availablePhones = useMemo(() => {
		const numbers = new Set<string>()
		if (task.phone) numbers.add(task.phone)
		taskPhoneVariants.forEach((p) => numbers.add(p))
		task.customer?.phones?.forEach((p) => {
			if (p.international) numbers.add(p.international)
			else if (p.national) numbers.add(p.national)
		})
		return Array.from(numbers).filter(Boolean)
	}, [task, taskPhoneVariants])

	// Lấy metadata từ task
	const taskMetadata = task.metadata as any
	const providerId = taskMetadata?.providerId
	const channelId = taskMetadata?.channelId
	const conversationId = taskMetadata?.conversationId
	const psid = taskMetadata?.psid

	const isEditMode = !!order

	const {
		form,
		values,
		errors,
		isSubmitting,
		provinces,
		districts,
		wards,
		isProvincesLoading,
		isDistrictsLoading,
		isWardsLoading,
		subtotal,
		finalShippingFee,
		totalAmount,
		itemFields,
		updateField,
		setValue,
		addOrderItem,
		removeOrderItem,
		updateOrderItem,
		handleProvinceChange,
		handleDistrictChange,
		handleWardChange,
		selectProduct,
	} = useOrderForm({
		order,
		initialData: {
			name: task.customerName || task.customer?.name || "",
			phone: task.phone || taskPhoneVariants[0] || task.customer?.phones?.[0]?.national || task.customer?.phones?.[0]?.international || "",
			email: task.customer?.email || "",
			addressLine: order?.shippingAddressLine || task?.order?.shippingAddress?.address || "",
			provinceId: order?.shippingProvinceId || "",
			districtId: order?.shippingDistrictId || "",
			wardId: order?.shippingWardId || "",
			country: order?.shippingCountry || task?.order?.shippingAddress?.country || "VN",
			discount: Number(order?.discount || task?.order?.discount) || 0,
			freeShipping: Number(order?.shippingFee || task?.order?.shippingFee) === 0,
			shippingFee: Number(order?.shippingFee || task?.order?.shippingFee) || 0,
			paymentMethod: order?.paymentMethod || task?.order?.paymentMethod || PaymentMethod.COD,
			notes: order?.notes || task?.order?.notes || "",
			customerNote: order?.customerNote || task?.order?.customerNote || "",
		},
		taskId: task.id,
		customerId: selectedCustomerId || task.customerId || undefined,
		providerId, // Truyền providerId từ task metadata
		channelId, // Truyền channelId từ task
		conversationId, // Truyền conversationId từ task metadata
		sourcePlatformId: psid, // Truyền psid từ task metadata
		orderType: OrderType.PHONE,
		useStructuredAddress: true, // Telesales dùng structured address (province/district/ward dropdowns)
		onSuccess: () => {}, // Will handle manually
		onError: () => {}, // Will handle manually
	})

	// Load shipping config khi vào edit mode
	useEffect(() => {
		if (order?.id && isEditMode) {
			// Lấy configId từ currentShipment hoặc lastShipment
			const configId = order.currentShipment?.metadata?.configId || order.lastShipment?.metadata?.configId
			
			if (configId) {
				// Kiểm tra config có tồn tại trong danh sách configs không
				const configExists = integrationConfigs.some(c => c.id === configId)
				if (configExists) {
					setSelectedShippingConfigId(configId)
					// Load shopId và serviceTypeId từ metadata
					const metadata = order.currentShipment?.metadata || order.lastShipment?.metadata
					if (metadata?.shopId) {
						setSelectedShopId(metadata.shopId)
					}
					if (metadata?.serviceTypeId) {
						setSelectedServiceTypeId(metadata.serviceTypeId)
					}
				}
			} else {
				setSelectedShippingConfigId(null)
			}
			
			// Reset mappings để check lại nếu có địa chỉ
			setProviderMappings({})
		} else if (!order?.id) {
			// Reset khi không có order
			setSelectedShippingConfigId(null)
			setSelectedShopId(null)
			setSelectedServiceTypeId(null)
			setProviderMappings({})
		}
	}, [order?.id, order?.currentShipment?.metadata, order?.lastShipment?.metadata, integrationConfigs, isEditMode])

	// Lấy danh sách providers unique từ configs
	const uniqueProviders = useMemo(() => {
		const providers = new Set<string>()
		integrationConfigs.forEach((config) => {
			providers.add(config.provider)
		})
		return Array.from(providers)
	}, [integrationConfigs])

	// Tự động check mappings khi đã chọn đủ province/district/ward
	useEffect(() => {
		if (
			values.provinceId &&
			values.districtId &&
			values.wardId &&
			uniqueProviders.length > 0
		) {
			const checkMappings = async () => {
				setIsCheckingMappings(true)
				try {
					const result = await checkAddressMappings({
						provinceId: values.provinceId!,
						districtId: values.districtId!,
						wardId: values.wardId!,
						providers: uniqueProviders,
					})
					setProviderMappings(result)

					// Tự động chọn config đầu tiên có mapping nếu chưa chọn (chỉ khi không phải edit mode)
					if (!isEditMode && !selectedShippingConfigId) {
						const providerWithMapping = uniqueProviders.find(
							(provider) => result[provider]?.hasMapping
						)
						if (providerWithMapping) {
							const configWithMapping = integrationConfigs.find(
								(config) => config.provider === providerWithMapping
							)
							if (configWithMapping) {
								setSelectedShippingConfigId(configWithMapping.id)
							}
						}
					}
				} catch (error) {
					console.error("Failed to check address mappings:", error)
				} finally {
					setIsCheckingMappings(false)
				}
			}

			checkMappings()
		} else {
			setProviderMappings({})
		}
		// Loại bỏ selectedShippingConfigId khỏi dependencies để tránh re-check khi click config
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [
		values.provinceId,
		values.districtId,
		values.wardId,
		uniqueProviders,
		isEditMode,
		integrationConfigs,
	])

	// Customer lookup logic
	useEffect(() => {
		if (!values.phone || values.phone.trim().length < 10) {
			setLookupCustomers([])
			setShowCustomerSelector(false)
			setSelectedCustomerId(null)
			return
		}

		const timeoutId = setTimeout(async () => {
			setIsLookingUpCustomer(true)
			try {
				// Gọi API lookup customer mới
				const customersResult = await lookupCustomer({ phone: values.phone })
				
				// Map kết quả về format cần thiết
				const customers: Array<{ id: string; name?: string; phones?: any[] }> = customersResult.map(customer => ({
					id: customer.id,
					name: customer.name,
					phones: customer.phones,
				}))

				setLookupCustomers(customers)
				setShowCustomerSelector(true)

				if (customers.length === 1) {
					setSelectedCustomerId(customers[0].id)
					setValue("customerId", customers[0].id)
					setValue("name", customers[0].name || "")
					if (customers[0].phones && customers[0].phones.length > 0) {
						const firstPhone = customers[0].phones[0]
						setValue("phone", firstPhone.national || firstPhone.international || values.phone)
					}
				} else if (task.customerId) {
					const matchingCustomer = customers.find(c => c.id === task.customerId)
					if (matchingCustomer) {
						setSelectedCustomerId(matchingCustomer.id)
						setValue("customerId", matchingCustomer.id)
						setValue("name", matchingCustomer.name || "")
						if (matchingCustomer.phones && matchingCustomer.phones.length > 0) {
							const firstPhone = matchingCustomer.phones[0]
							setValue("phone", firstPhone.national || firstPhone.international || values.phone)
						}
					} else {
						setSelectedCustomerId(null)
						setValue("customerId", null)
					}
				} else {
					setSelectedCustomerId(null)
					setValue("customerId", null)
				}
			} catch (error) {
				console.error("Failed to lookup customer:", error)
				setLookupCustomers([])
				setShowCustomerSelector(true)
			} finally {
				setIsLookingUpCustomer(false)
			}
		}, 500)

		return () => clearTimeout(timeoutId)
	}, [values.phone, task.metadata, task.customerId, setValue, psid, conversationId])

	// Handle customer selection
	const handleSelectCustomer = useCallback((customer: { id: string; name?: string; phones?: any[] } | null) => {
		if (customer) {
			setSelectedCustomerId(customer.id)
			setValue("customerId", customer.id)
			setValue("name", customer.name || "")
			if (customer.phones && customer.phones.length > 0) {
				const firstPhone = customer.phones[0]
				setValue("phone", firstPhone.national || firstPhone.international || values.phone)
			}
		} else {
			setSelectedCustomerId(null)
			setValue("customerId", null)
		}
	}, [setValue, values.phone])

	// Handle submit với shipment data
	const handleSubmit = useCallback(async () => {
		try {
			const formData = {
				name: values.name.trim(),
				phone: values.phone.trim(),
				email: values.email?.trim() || "",
				addressLine: values.addressLine.trim(),
				provinceId: values.provinceId,
				districtId: values.districtId,
				wardId: values.wardId,
				country: values.country.trim() || "VN",
				products: values.items,
				discount: values.discount,
				shippingFee: values.freeShipping ? 0 : values.shippingFee,
				freeShipping: values.freeShipping,
				paymentMethod: values.paymentMethod,
				notes: values.notes?.trim() || "",
				customerNote: values.customerNote?.trim() || "",
			}

			// Chuẩn bị shipment data nếu có config được chọn
			let shipmentData: {
				shippingProvider: string
				shippingMethod: string
				configId: string
				shopId?: string
				serviceTypeId?: number
				providerProvinceId?: string
				providerDistrictId?: string
				providerWardId?: string
				shipmentItems: Array<{
					title: string
					quantity: number
					price: number
					weight?: number
					length?: number
					width?: number
					height?: number
					sku?: string
					productId?: string
					orderItemId?: string
				}>
			} | undefined

			if (selectedShippingConfigId) {
				const selectedConfig = integrationConfigs.find(c => c.id === selectedShippingConfigId)
				if (selectedConfig) {
					const provider = selectedConfig.provider
					const mappingResult = providerMappings[provider]

					// Chỉ tạo shipment nếu có mapping
					if (mappingResult?.hasMapping) {
						// Lấy provider address IDs từ mapping result
						const providerProvinceId = mappingResult.province?.providerAddressId
						const providerDistrictId = mappingResult.district?.providerAddressId
						const providerWardId = mappingResult.ward?.providerAddressId

						// Map order items thành shipment items
						const shipmentItems = values.items
							.filter(item => item.productId && !item.isGift)
							.map(item => ({
								title: item.title,
								quantity: item.quantity,
								price: item.price,
								weight: item.weight,
								length: item.length,
								width: item.width,
								height: item.height,
								productId: item.productId,
							}))

						if (shipmentItems.length > 0 && providerProvinceId && providerDistrictId && providerWardId) {
							shipmentData = {
								shippingProvider: provider,
								shippingMethod: ShippingMethod.STANDARD,
								configId: selectedConfig.id,
								shopId: selectedShopId || undefined,
								serviceTypeId: selectedServiceTypeId || undefined,
								providerProvinceId,
								providerDistrictId,
								providerWardId,
								shipmentItems,
							}
						}
					}
				}
			}

			if (isEditMode && order?.id) {
				// Update order
				const dto = formatUpdateOrderDto({
					formData,
					customerId: selectedCustomerId || task.customerId || undefined,
					shipmentData,
				})

				const result = await updateOrder(order.id, dto)

				showSuccessToast({
					title: "Cập nhật đơn hàng thành công",
					content: `Đã cập nhật đơn hàng #${result.orderNumber} cho ${task.customerName || task.phone}`,
				})

				onSuccess?.(result)
			} else {
				// Create order
				const dto = formatCreateOrderDto({
					formData,
					conversationId,
					sourcePlatformId: psid,
					customerId: selectedCustomerId || task.customerId || undefined,
					channelId,
					taskId: task.id,
					orderType: OrderType.PHONE,
					providerId,
					shipmentData,
				})

				const result = await createOrder(dto)

				showSuccessToast({
					title: "Tạo đơn hàng thành công",
					content: `Đã tạo đơn hàng #${result.orderNumber} cho ${task.customerName || task.phone}`,
				})

				updateTask({
					...task,
					orderId: result.id,
					order: {
						id: result.id,
						orderNumber: result.orderNumber,
						orderStatus: result.orderStatus,
						items: result.items?.map(item => ({
							id: item.id,
							title: item.title,
							quantity: item.quantity,
							price: item.price,
							total: item.total,
						})),
					},
				})

				onSuccess?.(result)
			}

		} catch (error: any) {
			showErrorToast({
				title: "Không thể lưu đơn hàng",
				content: error.message || "Vui lòng thử lại sau",
			})
		}
	}, [
		values,
		isEditMode,
		order?.id,
		selectedShippingConfigId,
		selectedShopId,
		selectedServiceTypeId,
		integrationConfigs,
		providerMappings,
		selectedCustomerId,
		task,
		conversationId,
		psid,
		channelId,
		providerId,
		onSuccess,
		updateTask,
	])

	const hasAddressSelected = !!(values.provinceId && values.districtId && values.wardId)

	return (
		<div className="overflow-hidden bg-slate-100">
			<div className="p-4 w-[90vw] overflow-y-hidden">
				<div className="h-[80vh] grid grid-cols-[2fr_3fr] gap-0 bg-white">
					{/* Column 1: Customer info */}
					<CustomerInfoSection
						control={form.control}
						values={values}
						errors={errors}
						availablePhones={availablePhones}
						isLookingUpCustomer={isLookingUpCustomer}
						lookupCustomers={lookupCustomers}
						showCustomerSelector={showCustomerSelector}
						selectedCustomerId={selectedCustomerId}
						onSelectCustomer={handleSelectCustomer}
						onFieldChange={updateField}
						provinces={provinces}
						districts={districts}
						wards={wards}
						isProvincesLoading={isProvincesLoading}
						isDistrictsLoading={isDistrictsLoading}
						isWardsLoading={isWardsLoading}
						onProvinceChange={handleProvinceChange}
						onDistrictChange={handleDistrictChange}
						onWardChange={handleWardChange}
					/>

					{/* Column 2: Right side - Shipping Config + Products + Payment & Summary */}
					<div className="h-[80vh] flex flex-col rounded-r-md border border-line">
						{/* Shipping Config Section - Top */}
						<TelesaleShippingConfigSection
							configs={integrationConfigs}
							selectedConfigId={selectedShippingConfigId}
							onSelectConfig={setSelectedShippingConfigId}
							isLoading={isLoadingIntegrationConfigs}
							providerMappings={providerMappings}
							isCheckingMappings={isCheckingMappings}
							hasAddressSelected={hasAddressSelected}
							selectedShopId={selectedShopId}
							selectedServiceTypeId={selectedServiceTypeId}
							onSelectShop={setSelectedShopId}
							onSelectServiceType={setSelectedServiceTypeId}
						/>

						{/* Products Section */}
						<OrderProductsSection
							itemFields={itemFields}
							values={values}
							availableProducts={availableProducts}
							onAddItem={addOrderItem}
							onRemoveItem={removeOrderItem}
							onUpdateItem={updateOrderItem}
							onSelectProduct={selectProduct}
						/>

						{/* Payment & Summary Section - Bottom Grid */}
						<div className="grid grid-cols-2 gap-0 flex-shrink-0">
							{/* Payment Section - Left */}
							<div className="flex flex-col border-r border-line">
								<header className="border-b border-line px-4 py-3 flex-shrink-0">
									<p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
										Thanh toán & vận chuyển
									</p>
									<h5 className="text-[0.8rem] font-semibold text-slate-900">Điều chỉnh chi phí</h5>
								</header>
								<div className="p-4 space-y-4 flex-1 overflow-y-auto custom-scrollbar">
									<div className="grid grid-cols-1 gap-4">
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Phương thức</label>
											<DefaultSelectDropdown
												options={PaymentMethodOptions}
												value={values.paymentMethod}
												getLabel={(opt) => opt.label}
												getValue={(opt) => opt.value}
												placeholder="Chọn phương thức thanh toán"
												allowClear
												onChange={(option) => {
													if (option) updateField("paymentMethod", option.value)
													else updateField("paymentMethod", PaymentMethod.COD)
												}}
												buttonClassName="!py-2 !text-sm"
												dropdownClassName="!min-w-[280px]"
											/>
										</div>
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Giảm giá</label>
											<CurrencyInput
												value={values.discount}
												onChange={(value) => updateField("discount", value)}
												placeholder="0"
											/>
										</div>
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Phí vận chuyển</label>
											<CurrencyInput
												value={values.shippingFee}
												onChange={(value) => updateField("shippingFee", value)}
												placeholder="0"
												disabled={values.freeShipping}
											/>
										</div>
										<div className="space-y-1.5 flex items-end">
											<label className="inline-flex items-center gap-2 text-xs text-slate-600">
												<input
													type="checkbox"
													checked={values.freeShipping}
													onChange={(e) => updateField("freeShipping", e.target.checked)}
													className="rounded border-slate-300 text-primary focus:ring-primary"
												/>
												Miễn phí vận chuyển
											</label>
										</div>
									</div>
								</div>
							</div>

							{/* Summary Section - Right */}
							<div className="flex flex-col">
								<header className="border-b border-line flex items-center justify-between px-4 py-3 flex-shrink-0">
									<div>
										<p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
											Tổng tiền
										</p>
										<h5 className="text-[0.8rem] font-semibold text-slate-900">Chi tiết thanh toán</h5>
									</div>
									{order && (
										<div className="text-[0.8rem] font-semibold text-slate-900 flex items-center gap-1">
											<span className="text-slate-600">Trạng thái:</span>
											<p className="text-slate-900 border border-line rounded-full px-3 py-0.5 text-[0.8rem] font-semibold flex items-center gap-1 justify-center">
												{ORDER_STATUS_CONFIG[order.orderStatus as keyof typeof ORDER_STATUS_CONFIG]?.label}
											</p>
										</div>
									)}
								</header>
								<div className="p-4 space-y-3 flex-1 flex flex-col">
									<div className="flex-1 space-y-3">
										<div className="flex items-center justify-between text-sm">
											<span className="text-slate-600">Tạm tính</span>
											<span className="font-semibold text-slate-900">{formatCurrency(subtotal)}</span>
										</div>
										<div className="flex items-center justify-between text-sm">
											<span className="text-slate-600">Giảm giá</span>
											<span className="font-semibold text-rose-600">- {formatCurrency(values.discount)}</span>
										</div>
										<div className="flex items-center justify-between text-sm">
											<span className="text-slate-600">Phí vận chuyển</span>
											<span className="font-semibold text-slate-900">{formatCurrency(finalShippingFee)}</span>
										</div>
										<div className="border-t border-line pt-3 flex items-center justify-between">
											<span className="text-sm uppercase text-primary font-semibold">Tổng cộng</span>
											<span className="text-2xl font-bold text-primary">{formatCurrency(totalAmount)}</span>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
			<div className="p-3 border-t border-line bg-white">
				<div className="flex items-center justify-end gap-2">
					<button
						type="button"
						onClick={onCancel}
						className="px-3 py-1.5 rounded-df border border-line text-[0.775rem] font-medium text-slate-600 hover:bg-slate-50 transition"
						disabled={isSubmitting}
					>
						Hủy
					</button>
					<button
						type="button"
						onClick={handleSubmit}
						disabled={isSubmitting}
						className="px-3 py-1.5 rounded-df bg-primary text-white text-[0.775rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
					>
						{isSubmitting ? "Đang lưu..." : isEditMode ? "Cập nhật đơn" : "Tạo đơn hàng"}
					</button>
				</div>
			</div>
		</div>
	)
})

TelesaleOrderForm.displayName = "TelesaleOrderForm"

export default TelesaleOrderForm
