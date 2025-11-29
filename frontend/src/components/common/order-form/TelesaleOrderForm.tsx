"use client"

import { memo, useEffect, useMemo, useState } from "react"
import { LuPlus as Plus, LuTrash2 as Trash } from "react-icons/lu"
import { formatCurrency, formatViCurrency } from "@/lib/server"
import { PaymentMethodOptions, ORDER_STATUS_CONFIG } from "@/features/orders"
import { PaymentMethod, OrderType } from "@/lib/shared/enums/order.enums"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showSuccessToast, showErrorToast } from "@/components/common/ToastMessage"
import { useOrderForm } from "./hooks/useOrderForm"
import type {
	AddressProvince,
	AddressDistrict,
	AddressWard,
} from "@/features/address/services/address.service"
import CurrencyInput from "./components/CurrencyInput"
import PhoneInput from "./components/PhoneInput"
import type { Order } from "@/features/orders"
import { TelesalesTask } from "@/features/telesales/types"
import { useTelesalesTasks } from "@/app/(private)/(telesale)/telesale/contexts/TelesalesTasksContext"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { lookupCustomerAndTasks } from "@/features/telesales/services/telesales-task.service"
import clsx from "clsx"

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
	const { updateTask } = useTelesalesTasks()
	const [isLookingUpCustomer, setIsLookingUpCustomer] = useState(false)
	const [lookupCustomers, setLookupCustomers] = useState<Array<{ id: string; name?: string; phones?: any[] }>>([])
	const [showCustomerSelector, setShowCustomerSelector] = useState(false)
	const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)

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
		isEditMode,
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
		handleSubmit,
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
		onSuccess: (updatedOrder) => {
			showSuccessToast({
				title: isEditMode ? "Cập nhật đơn hàng thành công" : "Tạo đơn hàng thành công",
				content: `Đã ${isEditMode ? "cập nhật" : "tạo"} đơn hàng #${updatedOrder.orderNumber} cho ${task.customerName || task.phone}`,
			})
			updateTask({
				...task,
				orderId: updatedOrder.id,
				order: {
					id: updatedOrder.id,
					orderNumber: updatedOrder.orderNumber,
					orderStatus: updatedOrder.orderStatus,
					items: updatedOrder.items?.map(item => ({
						id: item.id,
						title: item.title,
						quantity: item.quantity,
						price: item.price,
						total: item.total,
					})),
				},
			})
			onSuccess?.(updatedOrder)
		},
		onError: (error) => {
			showErrorToast({
				title: "Không thể lưu đơn hàng",
				content: error.message || "Vui lòng thử lại sau",
			})
		},
	})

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
				const params: {
					phone?: string
					psid?: string
					conversationId?: string
				} = { phone: values.phone }

				if (psid) {
					params.psid = psid
				}
				if (conversationId) {
					params.conversationId = conversationId
				}

				const result = await lookupCustomerAndTasks(params)
				const customers: Array<{ id: string; name?: string; phones?: any[] }> = []

				if (result.customerById) {
					customers.push({
						id: result.customerById.id,
						name: result.customerById.name,
						phones: result.customerById.phones,
					})
				}
				if (result.customerBySearch && result.customerBySearch.id !== result.customerById?.id) {
					customers.push({
						id: result.customerBySearch.id,
						name: result.customerBySearch.name,
						phones: result.customerBySearch.phones,
					})
				}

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

	return (
		<div className="overflow-hidden bg-slate-100">
			<div className="p-4 w-[90vw] overflow-y-hidden">
				<div className="h-[80vh] grid grid-cols-[2fr_3fr] gap-0 bg-white">
					{/* Column 1: Customer info, Notes */}
					<div className="h-[80vh] flex flex-col min-h-0 overflow-y-scroll custom-scrollbar rounded-l-md border border-r-0 border-line">
						<section className="border-r border-line">
							<header className="flex items-center justify-between border-b border-line px-4 py-3">
								<div>
									<p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
										Khách hàng
									</p>
									<h5 className="text-[0.8rem] font-semibold text-slate-900">
										Thông tin liên hệ & địa chỉ
									</h5>
								</div>
							</header>
							<div className="p-4 space-y-4">
								{/* Customer Selector */}
								{(isLookingUpCustomer) && (
									<div className="space-y-2">
										<div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
										<div className="space-y-2">
											<div className="h-16 bg-slate-200 rounded-df animate-pulse" />
											<div className="h-10 bg-slate-200 rounded-df animate-pulse" />
										</div>
									</div>
								)}
								{!isLookingUpCustomer && showCustomerSelector && (
									<div className="space-y-1.5">
										{lookupCustomers.length > 0 && (
											<>
												<label className="text-xs font-semibold text-slate-600">
													Khách hàng tìm thấy ({lookupCustomers.length})
												</label>
												<div className="space-y-2">
													{lookupCustomers.map((customer, index) => (
														<button
															key={customer.id}
															type="button"
															onClick={() => {
																setSelectedCustomerId(customer.id)
																setValue("customerId", customer.id)
																setValue("name", customer.name || "")
																if (customer.phones && customer.phones.length > 0) {
																	const firstPhone = customer.phones[0]
																	setValue("phone", firstPhone.national || firstPhone.international || values.phone)
																}
															}}
															className={clsx(
																"w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3",
																selectedCustomerId === customer.id && "bg-primary/5 border-l-2 border-l-primary"
															)}
														>
															<div className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
																<span className="text-xs font-semibold text-slate-600">{index + 1}</span>
															</div>
															<div className="flex-1 min-w-0">
																<div className="text-sm font-medium text-slate-900 truncate">
																	{customer.name || "Không có tên"}
																</div>
																{customer.phones && customer.phones.length > 0 && (
																	<div className="text-xs text-slate-500 mt-0.5 truncate">
																		{customer.phones.map((p: any, idx: number) => (
																			<span key={idx}>
																				{p.national || p.international}
																				{idx < customer.phones!.length - 1 && ", "}
																			</span>
																		))}
																	</div>
																)}
															</div>
															{selectedCustomerId === customer.id && (
																<div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
																	<div className="w-2 h-2 rounded-full bg-white" />
																</div>
															)}
														</button>
													))}
												</div>
											</>
										)}

										{/* Luôn hiển thị option "Tạo mới" */}
										<button
											type="button"
											onClick={() => {
												setSelectedCustomerId(null)
												setValue("customerId", null)
											}}
											className={clsx(
												"w-full text-left p-2 py-3 rounded border transition-colors flex items-center gap-2",
												selectedCustomerId === null
													? "border-primary bg-primary/5 border-solid"
													: "border-dashed border-line hover:border-primary/50 hover:bg-slate-50"
											)}
										>
											<Plus className="w-3 h-3 text-slate-500 flex-shrink-0" />
											<span className="text-xs font-semibold text-slate-600 flex-1">
												Tạo khách hàng mới
											</span>
											{selectedCustomerId === null && (
												<div className="flex-shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
													<div className="w-2 h-2 rounded-full bg-white" />
												</div>
											)}
										</button>
									</div>
								)}

								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Tên khách hàng *</label>
										<input
											type="text"
											value={values.name}
											onChange={(e) => updateField("name", e.target.value)}
											placeholder="Nhập tên khách hàng"
											className="input-normal"
										/>
										{errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
									</div>
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Số điện thoại *</label>
										<PhoneInput
											value={values.phone}
											onChange={(value) => updateField("phone", value)}
											phoneNumbers={availablePhones}
											placeholder="Số điện thoại"
										/>
										{errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
									</div>
								</div>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Email</label>
										<input
											type="email"
											value={values.email}
											onChange={(e) => updateField("email", e.target.value)}
											placeholder="Email"
											className="input-normal"
										/>
									</div>
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Quốc gia</label>
										<input
											type="text"
											value={values.country}
											onChange={(e) => updateField("country", e.target.value)}
											placeholder="VN"
											className="input-normal"
										/>
									</div>
								</div>
								<div className="space-y-1.5">
									<label className="text-xs font-semibold text-slate-600">Địa chỉ chi tiết *</label>
									<input
										type="text"
										{...form.register("addressLine")}
										placeholder="Số nhà, tên đường..."
										className="input-normal"
									/>
									{errors.addressLine && <p className="text-xs text-red-600">{errors.addressLine.message}</p>}
								</div>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Tỉnh / Thành phố *</label>
										<DefaultSelectDropdown
											options={provinces}
											value={values.provinceId || null}
											onChange={(opt) => handleProvinceChange(opt?.id || "")}
											getLabel={(opt) => opt.name}
											getValue={(opt) => opt.id}
											placeholder={isProvincesLoading ? "Đang tải..." : "Chọn tỉnh/thành phố"}
											buttonClassName="input-normal"
											disabled={isProvincesLoading}
										/>
										{errors.provinceId && <p className="text-xs text-red-600">{errors.provinceId.message}</p>}
									</div>
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Quận / Huyện *</label>
										<DefaultSelectDropdown
											options={districts}
											value={values.districtId || null}
											onChange={(opt) => handleDistrictChange(opt?.id || "")}
											getLabel={(opt) => opt.name}
											getValue={(opt) => opt.id}
											placeholder={
												!values.provinceId
													? "Chọn tỉnh trước"
													: isDistrictsLoading
														? "Đang tải..."
														: "Chọn quận/huyện"
											}
											buttonClassName="input-normal"
											disabled={!values.provinceId || isDistrictsLoading}
										/>
										{errors.districtId && <p className="text-xs text-red-600">{errors.districtId.message}</p>}
									</div>
									<div className="space-y-1.5 col-span-2">
										<label className="text-xs font-semibold text-slate-600">Phường / Xã *</label>
										<DefaultSelectDropdown
											options={wards}
											value={values.wardId || null}
											onChange={(opt) => handleWardChange(opt?.id || "")}
											getLabel={(opt) => opt.name}
											getValue={(opt) => opt.id}
											placeholder={
												!values.districtId
													? "Chọn quận trước"
													: isWardsLoading
														? "Đang tải..."
														: "Chọn phường/xã"
											}
											buttonClassName="input-normal"
											disabled={!values.districtId || isWardsLoading}
										/>
										{errors.wardId && <p className="text-xs text-red-600">{errors.wardId.message}</p>}
									</div>
								</div>

								{/* Notes */}
								<div className="border-t border-line pt-4 space-y-4">
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Ghi chú nội bộ</label>
										<textarea
											value={values.notes}
											onChange={(e) => updateField("notes", e.target.value)}
											placeholder="Nhập ghi chú nội bộ..."
											className="w-full input-normal min-h-[100px]"
										/>
									</div>
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Ghi chú cho khách</label>
										<textarea
											value={values.customerNote}
											onChange={(e) => updateField("customerNote", e.target.value)}
											placeholder="Thông tin gửi khách hàng..."
											className="w-full input-normal min-h-[100px]"
										/>
									</div>
								</div>
							</div>
						</section>
					</div>

					{/* Column 2: Right side - Products (top) + Payment & Summary (bottom grid) */}
					<div className="h-[80vh] flex flex-col rounded-r-md border border-line">
						{/* Products Section - Top */}
						<div className="flex-1 min-h-0 flex flex-col border-b border-line">
							<section className="h-full overflow-y-hidden flex flex-col">
								<header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 flex-shrink-0">
									<div>
										<p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
											Sản phẩm
										</p>
										<h5 className="text-[0.8rem] font-semibold text-slate-900">
											Danh sách sản phẩm trong đơn
										</h5>
									</div>
									<div className="flex items-center gap-2">
										<button
											type="button"
											onClick={addOrderItem}
											className="flex items-center gap-1 px-3 py-1.5 text-[0.775rem] font-semibold rounded bg-primary text-white hover:bg-primary-dark transition"
										>
											<Plus className="w-4 h-4" />
											Thêm sản phẩm
										</button>
									</div>
								</header>
								<div className="flex-1 overflow-y-auto custom-scrollbar">
									<div className="overflow-x-auto custom-scrollbar">
										<table className="w-full text-xs border border-line rounded-lg overflow-hidden">
											<thead className="bg-slate-50 text-slate-600">
												<tr>
													<th className="px-3 py-2 w-10 text-left font-semibold">#</th>
													<th className="px-3 py-2 text-left font-semibold min-w-[180px]">Sản phẩm</th>
													<th className="px-3 py-2 text-left font-semibold w-40">Đơn giá</th>
													<th className="px-3 py-2 text-left font-semibold w-28">Số lượng</th>
													<th className="px-3 py-2 text-center font-semibold w-24">Tặng kèm</th>
													<th className="px-3 py-2 text-right font-semibold w-32">Thành tiền</th>
													<th className="px-3 py-2 text-center font-semibold w-16">Xóa</th>
												</tr>
											</thead>
											<tbody>
												{itemFields.map((field, index) => {
													const item = values.items[index]
													return (
														<tr
															key={field.id}
															className="group border-t border-line even:bg-slate-50/40 text-slate-800"
														>
															<td className="px-3 py-2">
																<span className="rounded-full bg-slate-100 text-slate-600 px-2 py-1 text-[0.7rem] font-semibold">
																	{index + 1}
																</span>
															</td>
															<td className="px-3 py-2">
																<DefaultSelectDropdown
																	options={availableProducts}
																	value={item.productId || null}
																	allowClear
																	onChange={(opt) => selectProduct(index, opt)}
																	getLabel={(opt) => `${opt.name}${opt.unit ? ` - ${opt.unit}` : ""}`}
																	getValue={(opt) => opt.id}
																	placeholder="Chọn sản phẩm"
																	buttonClassName="!py-2 !text-xs !rounded-md"
																	dropdownClassName="!min-w-[280px]"
																	optionTextClassName="text-xs"
																	usePortal={true}
																/>
															</td>
															<td className="px-3 py-2">
																<CurrencyInput
																	value={item.price}
																	onChange={(value) => updateOrderItem(index, "price", value)}
																	placeholder="0"
																/>
															</td>
															<td className="px-3 py-2">
																<input
																	type="number"
																	min={1}
																	value={item.quantity}
																	onChange={(e) => updateOrderItem(index, "quantity", Number(e.target.value))}
																	className="input-normal !py-2 !text-xs"
																/>
															</td>
															<td className="px-3 py-2 text-center">
																<input
																	type="checkbox"
																	checked={item.isGift || false}
																	onChange={(e) => updateOrderItem(index, "isGift", e.target.checked)}
																	className="rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
																	title="Hàng tặng kèm - không tính vào tổng đơn hàng"
																/>
															</td>
															<td className="px-3 py-2 text-right text-[0.85rem] font-semibold text-slate-900">
																{item.isGift ? (
																	<span className="text-slate-400 line-through">
																		{formatViCurrency(item.quantity * item.price)}
																	</span>
																) : (
																	formatViCurrency(item.quantity * item.price)
																)}
															</td>
															<td className="px-3 py-2 flex items-center justify-center">
																<button
																	type="button"
																	onClick={() => removeOrderItem(index)}
																	className="inline-flex items-center justify-center p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
																	title="Xóa sản phẩm"
																>
																	<Trash size={16} />
																</button>
															</td>
														</tr>
													)
												})}
											</tbody>
										</table>
									</div>
								</div>
							</section>
						</div>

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

