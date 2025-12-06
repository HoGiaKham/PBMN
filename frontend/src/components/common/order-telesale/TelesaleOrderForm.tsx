"use client"

import { useTelesalesTasks } from "@/app/(private)/(telesale)/telesale/contexts/TelesalesTasksContext"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showErrorToast, showSuccessToast } from "@/components/common/ToastMessage"
import { checkAddressMappings, type ProviderMappingResult } from "@/features/address"
import { lookupCustomer } from "@/features/customers"
import type { Order } from "@/features/orders"
import { formatCreateOrderDto, formatUpdateOrderDto, PaymentMethodOptions } from "@/features/orders"
import { createOrUpdateOrder } from "@/features/orders/services/order.service"
import { TelesalesTask } from "@/features/telesales/types"
import { formatCurrency } from "@/lib/server"
import { OrderType, PaymentMethod, ShippingMethod } from "@/lib/shared/enums/order.enums"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { memo, useCallback, useEffect, useMemo, useState } from "react"
import { FormProvider } from "react-hook-form"
import CurrencyInput from "../form/CurrencyInput"
import { CustomerInfoSection } from "../order-form/components/CustomerInfoSection"
import { OrderProductsSection } from "../order-form/components/OrderProductsSection"
import { useOrderForm } from "../order-form/hooks/useOrderForm"
import { OrderStatusDisplay } from "./components/OrderStatusDisplay"
import { ShippingConfigSection } from "./components/ShippingConfigSection"
import { canEditOrder } from "./utils/canEditOrder"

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
	const [providerMappings, setProviderMappings] = useState<Record<string, ProviderMappingResult>>({})
	const [isCheckingMappings, setIsCheckingMappings] = useState(false)

	// Check edit permission
	const isEditable = canEditOrder(order)
	const isEditMode = !!order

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
		providerId,
		channelId,
		conversationId,
		sourcePlatformId: psid,
		orderType: OrderType.PHONE,
		useStructuredAddress: true,
		onSuccess: () => { },
		onError: () => { },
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
					setValue("shippingConfigId", configId)
					// Load shopId và serviceTypeId từ metadata
					const metadata = order.currentShipment?.metadata || order.lastShipment?.metadata
					if (metadata?.shopId) {
						setValue("providerConfig.shopId", metadata.shopId)
					}
					if (metadata?.serviceTypeId) {
						setValue("providerConfig.serviceTypeId", metadata.serviceTypeId)
					}
				}
			} else {
				setValue("shippingConfigId", "")
			}

			// Reset mappings để check lại nếu có địa chỉ
			setProviderMappings({})
		} else if (!order?.id) {
			// Reset khi không có order
			setValue("shippingConfigId", "")
			setValue("providerConfig.shopId", "")
			setValue("providerConfig.serviceTypeId", 2)
			setProviderMappings({})
		}
	}, [order?.id, order?.currentShipment?.metadata, order?.lastShipment?.metadata, integrationConfigs, isEditMode, setValue])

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
					if (!isEditMode && !values.shippingConfigId) {
						const providerWithMapping = uniqueProviders.find(
							(provider) => result[provider]?.hasMapping
						)
						if (providerWithMapping) {
							const configWithMapping = integrationConfigs.find(
								(config) => config.provider === providerWithMapping
							)
							if (configWithMapping) {
								setValue("shippingConfigId", configWithMapping.id)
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
	}, [
		values.provinceId,
		values.districtId,
		values.wardId,
		values.shippingConfigId,
		uniqueProviders,
		isEditMode,
		integrationConfigs,
		setValue,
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
				const customersResult = await lookupCustomer({ phone: values.phone })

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
		if (!isEditable) {
			showErrorToast({
				title: "Không thể chỉnh sửa",
				content: "Đơn hàng này đã được gửi vận chuyển, không thể chỉnh sửa.",
			})
			return
		}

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

			// Chuẩn bị shipment data nếu có config được chọn và chưa có currentShipment
			// Telesale chỉ có thể tạo shipment khi chưa có currentShipment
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

			// Chỉ tạo shipment nếu chưa có currentShipment
			if (values.shippingConfigId && !order?.currentShipment) {
				const selectedConfig = integrationConfigs.find(c => c.id === values.shippingConfigId)
				if (selectedConfig) {
					const provider = selectedConfig.provider
					const mappingResult = providerMappings[provider]

					// Chỉ tạo shipment nếu có mapping
					if (mappingResult?.hasMapping) {
						const providerProvinceId = mappingResult.province?.providerAddressId
						const providerDistrictId = mappingResult.district?.providerAddressId
						const providerWardId = mappingResult.ward?.providerAddressId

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
								shopId: values.providerConfig?.shopId || undefined,
								serviceTypeId: values.providerConfig?.serviceTypeId || undefined,
								providerProvinceId,
								providerDistrictId,
								providerWardId,
								shipmentItems,
							}
						}
					}
				}
			}

			// Sử dụng createOrUpdateOrder - nếu có orderId thì update, không có thì create
			let finalDto: any

			if (isEditMode && order?.id) {
				const updateDto = formatUpdateOrderDto({
					formData,
					customerId: selectedCustomerId || task.customerId || undefined,
					shipmentData,
				})
				finalDto = { ...updateDto, orderId: order.id }
			} else {
				const createDto = formatCreateOrderDto({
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
				finalDto = createDto
			}

			const result = await createOrUpdateOrder(finalDto)

			showSuccessToast({
				title: isEditMode ? "Cập nhật đơn hàng thành công" : "Tạo đơn hàng thành công",
				content: `Đã ${isEditMode ? "cập nhật" : "tạo"} đơn hàng #${result.orderNumber} cho ${task.customerName || task.phone}`,
			})

			if (!isEditMode) {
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
						})) || [],
					},
				})
			}

			onSuccess?.(result)

		} catch (error: any) {
			showErrorToast({
				title: "Không thể lưu đơn hàng",
				content: error.message || "Vui lòng thử lại sau",
			})
		}
	}, [
		values,
		isEditMode,
		isEditable,
		order?.id,
		order?.currentShipment,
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
		<FormProvider {...form}>
			<div className="overflow-hidden bg-slate-100">
				<div className="p-4 w-[90vw] overflow-y-hidden">
					<div className="h-[80vh] grid grid-cols-[2fr_3fr] gap-0 bg-white">
						{/* Column 1: Customer info + Payment */}
						<div className="h-full flex flex-col rounded-l-md border border-r-0 border-line overflow-hidden">
							<div className="overflow-y-scroll custom-scrollbar">
								<div className="border-r border-line">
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

									{/* Payment Section - Nằm trong scroll */}
									<div className="border-t border-line">
										<header className="border-b border-line px-3 py-2">
											<p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
												Thanh toán & vận chuyển
											</p>
											<h5 className="text-[0.8rem] font-semibold text-slate-900">Điều chỉnh chi phí</h5>
										</header>
										<div className="p-3 space-y-2">
											<div className="grid grid-cols-1 gap-2">
												<div className="space-y-1">
													<label className="text-[0.7rem] font-semibold text-slate-600">Phương thức</label>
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
														buttonClassName="!py-1.5 !text-xs"
														dropdownClassName="!min-w-[280px]"
														disabled={!isEditable}
													/>
												</div>
												<div className="space-y-1">
													<label className="text-[0.7rem] font-semibold text-slate-600">Phí vận chuyển</label>
													<CurrencyInput
														value={values.shippingFee}
														onChange={(value) => updateField("shippingFee", value)}
														placeholder="0"
														disabled={values.freeShipping || !isEditable}
													/>
												</div>
												<div className="flex items-center">
													<label className="inline-flex items-center gap-1.5 text-[0.7rem] text-slate-600">
														<input
															type="checkbox"
															checked={values.freeShipping}
															onChange={(e) => updateField("freeShipping", e.target.checked)}
															className="rounded border-slate-300 text-primary focus:ring-primary w-3.5 h-3.5"
															disabled={!isEditable}
														/>
														Miễn phí vận chuyển
													</label>
												</div>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>

						{/* Column 2: Right side - Shipping Config + Products + Summary */}
						<div className="h-[80vh] flex flex-col rounded-r-md border border-line">
							{/* Shipping Config Section - Top */}
							<ShippingConfigSection
								configs={integrationConfigs}
								isLoading={isLoadingIntegrationConfigs}
								providerMappings={providerMappings}
								isCheckingMappings={isCheckingMappings}
								hasAddressSelected={hasAddressSelected}
								disabled={!isEditable}
							/>

							<div className="flex-1 min-h-0 flex flex-col">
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

								{/* Summary Section - Rút gọn thành 1 hàng */}
								<div className="flex-shrink-0 border-t border-line px-3 py-2 flex items-center justify-between bg-slate-50">
									<div className="flex items-center gap-2">
										<span className="text-xs uppercase text-primary font-semibold">Tổng cộng:</span>
									</div>
									<span className="text-lg font-bold text-primary">{formatCurrency(totalAmount)}</span>
								</div>
							</div>
						</div>
					</div>
				</div>
				<div className="p-3 border-t border-line bg-white">
					<div className="flex items-center justify-between gap-4">
						{/* Status Display - Hiển thị trạng thái order và shipment */}
						<div className="flex-1">
							{order && (
								<div className="flex items-center gap-3">
									<OrderStatusDisplay order={order} />
									{!isEditable && (
										<span className="text-xs text-amber-600 font-medium">
											⚠️ Đã gửi vận chuyển, không thể chỉnh sửa
										</span>
									)}
								</div>
							)}
						</div>
						<div className="flex items-center gap-2">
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
								disabled={isSubmitting || !isEditable}
								className="px-3 py-1.5 rounded-df bg-primary text-white text-[0.775rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
							>
								{isSubmitting ? "Đang lưu..." : isEditMode ? "Cập nhật đơn" : "Tạo đơn hàng"}
							</button>
						</div>
					</div>
				</div>
			</div>
		</FormProvider>
	)
})

TelesaleOrderForm.displayName = "TelesaleOrderForm"

export default TelesaleOrderForm

