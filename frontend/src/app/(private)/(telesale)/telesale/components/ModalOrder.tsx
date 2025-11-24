"use client"

import { showToast } from "@/components/common/ToastMessage"
import CurrencyInput from "@/components/common/chat/conversation-order/CurrencyInput"
import PhoneInput from "@/components/common/chat/conversation-order/PhoneInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import {
	createOrder,
	formatCreateOrderDto,
	formatUpdateOrderDto,
	OrderType,
	PaymentMethod,
	PaymentMethodOptions,
	updateOrder,
} from "@/features/orders"
import { getOrderById } from "@/features/orders/services/order-service"
import { Order } from "@/features/orders/types/order.types"
import { TelesalesTask } from "@/features/telesales/types"
import { formatCurrency } from "@/lib/server"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import { memo, useCallback, useEffect, useMemo, useState } from "react"
import { LuPlus as Plus, LuTrash2 as Trash } from "react-icons/lu"

interface ModalOrderProps {
	task: TelesalesTask | null
	isOpen: boolean
	onClose: () => void
	onCreated?: () => void
}

interface ProductItem {
	id: string
	productId?: string
	title: string
	subtitle: string
	quantity: number
	price: number
}

const createEmptyProduct = (): ProductItem => ({
	id:
		typeof crypto !== "undefined" && crypto.randomUUID
			? crypto.randomUUID()
			: Date.now().toString(),
	productId: undefined,
	title: "",
	subtitle: "",
	quantity: 1,
	price: 0,
})

const ModalOrder = memo(({ task, isOpen, onClose, onCreated }: ModalOrderProps) => {
	const [order, setOrder] = useState<Order | null>(null)
	const [loadingOrder, setLoadingOrder] = useState(false)

	// Load order when modal opens and task has orderId
	useEffect(() => {
		if (isOpen && task?.orderId) {
			setLoadingOrder(true)
			getOrderById(task.orderId)
				.then((orderData) => {
					setOrder(orderData)
				})
				.catch((error) => {
					console.error("Failed to load order:", error)
					showToast({
						type: "ERROR",
						status: "failed",
						title: "Không thể tải đơn hàng",
						content: error?.message || "Vui lòng thử lại sau",
					})
				})
				.finally(() => {
					setLoadingOrder(false)
				})
		} else {
			setOrder(null)
		}
	}, [isOpen, task?.orderId])

	const title = task
		? task.orderId
			? `Chỉnh sửa đơn hàng · ${task.customerName || task.phone || "Khách hàng"}`
			: `Tạo đơn hàng · ${task.customerName || task.phone || "Khách hàng"}`
		: "Tạo đơn hàng"

	if (!task) {
		return (
			<Modal title={title} isOpen={isOpen} onClose={onClose}>
				<div className="p-6 text-center text-sm text-slate-500">
					Không tìm thấy thông tin khách hàng. Vui lòng thử lại.
				</div>
			</Modal>
		)
	}

	return (
		<Modal title={title} isOpen={isOpen} onClose={onClose}>
			{loadingOrder ? (
				<div className="p-6 text-center text-sm text-slate-500">
					Đang tải đơn hàng...
				</div>
			) : (
				<OrderForm
					task={task}
					order={order || undefined}
					onCancel={onClose}
					onSuccess={() => {
						onCreated?.()
						onClose()
					}}
				/>
			)}
		</Modal>
	)
})

interface OrderFormProps {
	task: TelesalesTask
	order?: Order
	onSuccess?: () => void
	onCancel: () => void
}

const OrderForm = memo(({ task, order, onSuccess, onCancel }: OrderFormProps) => {
	const { getProductsByFlowId } = useTelesalesUserSettings()
	const [name, setName] = useState("")
	const [phone, setPhone] = useState("")
	const [email, setEmail] = useState("")
	const [address, setAddress] = useState("")
	const [city, setCity] = useState("")
	const [state, setState] = useState("")
	const [postalCode, setPostalCode] = useState("")
	const [country, setCountry] = useState("VN")
	const [orderItems, setOrderItems] = useState<ProductItem[]>([createEmptyProduct()])
	const [discount, setDiscount] = useState(0)
	const [freeShipping, setFreeShipping] = useState(false)
	const [shippingFee, setShippingFee] = useState(0)
	const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.COD)
	const [notes, setNotes] = useState("")
	const [customerNote, setCustomerNote] = useState("")
	const [isSubmitting, setIsSubmitting] = useState(false)

	// Lấy products từ flow của task (lấy từ field flowId trực tiếp, không phải từ metadata)
	const availableProductList = useMemo(() => {
		const products = getProductsByFlowId(task.flowId)
		// Convert ProductInFlow sang format Product để tương thích với code hiện tại
		return products.map((p) => ({
			id: p.productId,
			name: p.productName || "",
			price: p.price || 0,
			unit: p.unit || undefined,
			category: p.categoryName ? { name: p.categoryName } : undefined,
		}))
	}, [getProductsByFlowId, task.flowId])

	const productMap = useMemo(() => {
		const map = new Map<string, typeof availableProductList[0]>()
		availableProductList.forEach((product) => map.set(product.id, product))
		return map
	}, [availableProductList])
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

	useEffect(() => {
		// Nếu có order, populate từ order, nếu không thì populate từ task metadata
		if (order) {
			// Populate từ order
			setName(order.customer?.name || task.customerName || "")
			const customerPhone =
				order.customerPhone ||
				order.customer?.phones?.[0]?.formattedNumber ||
				order.customer?.phones?.[0]?.internationalNumber ||
				task.phone ||
				taskPhoneVariants[0] ||
				""
			setPhone(customerPhone)
			setEmail(order.customer?.email || task.customer?.email || "")

			const shippingAddress = order.shippingAddress
			setAddress(shippingAddress?.address || "")
			setCity(shippingAddress?.city || "")
			setState(shippingAddress?.state || "")
			setPostalCode(shippingAddress?.postalCode || "")
			setCountry(shippingAddress?.country || "VN")

			// Populate order items từ order items (mỗi item có productId)
			const orderItemsData =
				order.items && order.items.length > 0
					? order.items.map((item, index) => {
						const fallbackId =
							typeof crypto !== "undefined" && crypto.randomUUID
								? crypto.randomUUID()
								: `${Date.now()}-${index}`
						const productFromCatalog =
							(item?.productId && productMap.get(item.productId)) || undefined
						return {
							id: item.id || fallbackId,
							productId: item?.productId ?? productFromCatalog?.id,
							title: item?.title ?? productFromCatalog?.name ?? "",
							subtitle: item?.subtitle ?? productFromCatalog?.category?.name ?? "",
							quantity: Number(item?.quantity) > 0 ? Number(item.quantity) : 1,
							price: Number(item?.price) >= 0 ? Number(item.price) : Number(productFromCatalog?.price) ?? 0,
						} as ProductItem
					})
					: [createEmptyProduct()]

			setOrderItems(orderItemsData)
			setDiscount(Number(order.discount) || 0)
			setShippingFee(Number(order.shippingFee) || 0)
			setFreeShipping(Number(order.shippingFee) === 0)
			setPaymentMethod(order.paymentMethod || PaymentMethod.COD)
			setNotes(order.notes || "")
			setCustomerNote(order.customerNote || "")
		} else {
			// Populate từ task metadata
			const metadata = task.metadata ?? {}

			setName(task.customerName || task.customer?.name || "")
			const customerPhone =
				task.customer?.phones?.[0]?.national ||
				task.customer?.phones?.[0]?.international ||
				""
			setPhone(task.phone || taskPhoneVariants[0] || customerPhone || "")
			setEmail(task.customer?.email || "")
			setAddress(metadata?.address || metadata?.street1 || "")
			setCity(metadata?.city || "")
			setState(metadata?.state || "")
			setPostalCode(metadata?.postalCode || "")
			setCountry(metadata?.country || "VN")
			
			// Bắt đầu với 1 empty order item, user sẽ chọn product từ availableProductList
			setOrderItems([createEmptyProduct()])
			setDiscount(Number(metadata?.discount) || 0)
			setShippingFee(Number(metadata?.shippingFee) || 0)
			setFreeShipping(Boolean(metadata?.freeShipping))
			setPaymentMethod(metadata?.paymentMethod || PaymentMethod.COD)
			setNotes(metadata?.notes || "")
			setCustomerNote(
				metadata?.customerMessage || metadata?.customerNote || task.metadata?.text || "",
			)
		}
	}, [task, order, taskPhoneVariants, productMap])

	const subtotal = useMemo(() => {
		return orderItems.reduce((sum, item) => {
			return sum + Number(item.quantity) * Number(item.price)
		}, 0)
	}, [orderItems])

	const finalShippingFee = useMemo(() => {
		return freeShipping ? 0 : shippingFee
	}, [freeShipping, shippingFee])

	const totalAmount = useMemo(() => {
		return Number(subtotal) - Number(discount) + Number(finalShippingFee)
	}, [subtotal, discount, finalShippingFee])

	const addOrderItem = useCallback(() => {
		setOrderItems((prev) => [...prev, createEmptyProduct()])
	}, [])

	const removeOrderItem = useCallback((id: string) => {
		setOrderItems((prev) => (prev.length <= 1 ? prev : prev.filter((item) => item.id !== id)))
	}, [])

	const updateOrderItem = useCallback((id: string, field: keyof ProductItem, value: any) => {
		setOrderItems((prev) =>
			prev.map((item) => {
				if (item.id !== id) return item
				if (field === "quantity") {
					const parsed = Number(value)
					return { ...item, quantity: parsed > 0 ? parsed : 1 }
				}
				if (field === "price") {
					const parsed = Number(value)
					return { ...item, price: parsed >= 0 ? parsed : 0 }
				}
				return { ...item, [field]: value }
			}),
		)
	}, [])

	const handleSelectProduct = useCallback(
		(rowId: string, selectedProduct: typeof availableProductList[0] | null) => {
			setOrderItems((prev) =>
				prev.map((item) => {
					if (item.id !== rowId) return item
					if (!selectedProduct) {
						return {
							...item,
							productId: undefined,
							title: "",
							subtitle: "",
							price: 0,
						}
					}
					return {
						...item,
						productId: selectedProduct.id, // Mỗi orderItem có productId từ flow
						title: selectedProduct.name,
						subtitle: selectedProduct.category?.name ?? "",
						price: selectedProduct.price ?? item.price,
					}
				}),
			)
		},
		[],
	)

	const handleSubmit = useCallback(async () => {
		if (!task) return
		if (!name.trim() || !phone.trim()) {
			showToast({
				type: "WARNING",
				status: "default",
				title: "Thiếu thông tin",
				content: "Vui lòng nhập tên và số điện thoại khách hàng.",
			})
			return
		}

		const validOrderItems = orderItems.filter((item) => item.productId && item.title && item.quantity > 0 && item.price >= 0)
		if (validOrderItems.length === 0) {
			showToast({
				type: "WARNING",
				status: "default",
				title: "Thiếu sản phẩm",
				content: "Vui lòng thêm ít nhất 1 sản phẩm hợp lệ.",
			})
			return
		}

		setIsSubmitting(true)
		try {
			const formData = {
				name,
				phone,
				email,
				address,
				city,
				state,
				postalCode,
				country,
				products: validOrderItems,
				discount,
				shippingFee,
				freeShipping,
				paymentMethod,
				notes,
				customerNote,
			}

			if (order?.id) {
				// Cập nhật order hiện có
				const updateDto = formatUpdateOrderDto({
					formData,
					customerId: task.customerId ?? undefined,
				})
				await updateOrder(order.id, updateDto)
				showToast({
					type: "SUCCESS",
					status: "success",
					title: "Cập nhật đơn hàng thành công",
					content: `Đã cập nhật đơn hàng #${order.orderNumber} cho ${task.customerName || task.phone}`,
				})
			} else {
				// Tạo order mới
				const dto = formatCreateOrderDto({
					formData,
					customerId: task.customerId ?? undefined,
					orderType: OrderType.PHONE,
				})
				await createOrder(dto)
				showToast({
					type: "SUCCESS",
					status: "success",
					title: "Tạo đơn hàng thành công",
					content: `Đã tạo đơn hàng cho ${task.customerName || task.phone}`,
				})
			}
			onSuccess?.()
		} catch (error: any) {
			showToast({
				type: "ERROR",
				status: "failed",
				title: "Không thể tạo đơn hàng",
				content: error?.message || "Đã xảy ra lỗi khi tạo đơn hàng",
			})
		} finally {
			setIsSubmitting(false)
		}
	}, [
		customerNote,
		discount,
		email,
		freeShipping,
		name,
		notes,
		onSuccess,
		order,
		paymentMethod,
		phone,
		orderItems,
		shippingFee,
		state,
		address,
		city,
		postalCode,
		country,
		task,
	])

	return (
		<div className="w-[85vw] max-h-[85vh] bg-white flex flex-col overflow-hidden">
			<div className="flex-1 overflow-y-auto custom-scrollbar min-h-0">
				<div className="p-4">
					<div className="grid grid-cols-[1fr_1fr] gap-5">
						{/* Left Column: Customer info, Payment, Notes */}
						<div className="space-y-5">
							{/* Customer info */}
							<section className="rounded-md border border-line">
								<header className="flex items-center justify-between border-b border-line px-4 py-3">
									<div>
										<p className="text-xs uppercase tracking-wide text-primary font-semibold">
											Khách hàng
										</p>
										<h5 className="text-base font-semibold text-slate-900">
											Thông tin liên hệ & địa chỉ
										</h5>
									</div>
								</header>
								<div className="p-4 space-y-4">
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Tên khách hàng *</label>
											<input
												type="text"
												value={name}
												onChange={(e) => setName(e.target.value)}
												placeholder="Nhập tên khách hàng"
												className="input-normal"
											/>
										</div>
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Số điện thoại *</label>
											<PhoneInput
												value={phone}
												onChange={setPhone}
												phoneNumbers={availablePhones}
												placeholder="Số điện thoại"
											/>
										</div>
									</div>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Email</label>
											<input
												type="email"
												value={email}
												onChange={(e) => setEmail(e.target.value)}
												placeholder="Email"
												className="input-normal"
											/>
										</div>
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Quốc gia</label>
											<input
												type="text"
												value={country}
												onChange={(e) => setCountry(e.target.value)}
												placeholder="VN"
												className="input-normal"
											/>
										</div>
									</div>
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Địa chỉ</label>
										<input
											type="text"
											value={address}
											onChange={(e) => setAddress(e.target.value)}
											placeholder="Địa chỉ giao hàng"
											className="input-normal"
										/>
									</div>
									<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Thành phố</label>
											<input
												type="text"
												value={city}
												onChange={(e) => setCity(e.target.value)}
												placeholder="Thành phố"
												className="input-normal"
											/>
										</div>
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Quận / Huyện</label>
											<input
												type="text"
												value={state}
												onChange={(e) => setState(e.target.value)}
												placeholder="Quận / Huyện"
												className="input-normal"
											/>
										</div>
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Mã bưu điện</label>
											<input
												type="text"
												value={postalCode}
												onChange={(e) => setPostalCode(e.target.value)}
												placeholder="700000"
												className="input-normal"
											/>
										</div>
									</div>
								</div>
							</section>

							{/* Payment */}
							<section className="rounded-md border border-line">
								<header className="border-b border-line px-4 py-3">
									<p className="text-xs uppercase tracking-wide text-primary font-semibold">
										Thanh toán & vận chuyển
									</p>
									<h5 className="text-base font-semibold text-slate-900">Điều chỉnh chi phí</h5>
								</header>
								<div className="p-4 space-y-4">
									<div className="grid grid-cols-1 gap-4">
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Phương thức</label>
											<DefaultSelectDropdown
												value={
													PaymentMethodOptions.find((option) => option.value === paymentMethod) || null
												}
												getLabel={(opt) => opt.label}
												getValue={(opt) => opt.value}
												options={PaymentMethodOptions}
												placeholder="Chọn phương thức thanh toán"
												allowClear
												onChange={(option) => {
													if (option) setPaymentMethod(option.value)
													else setPaymentMethod(PaymentMethod.COD)
												}}
												buttonClassName="!py-2 !text-sm"
												dropdownClassName="!min-w-[280px]"
											/>
										</div>
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Giảm giá</label>
											<CurrencyInput value={discount} onChange={setDiscount} placeholder="0" />
										</div>
										<div className="space-y-1.5">
											<label className="text-xs font-semibold text-slate-600">Phí vận chuyển</label>
											<CurrencyInput
												value={shippingFee}
												onChange={setShippingFee}
												placeholder="0"
												disabled={freeShipping}
											/>
										</div>
										<div className="space-y-1.5 flex items-end">
											<label className="inline-flex items-center gap-2 text-xs text-slate-600">
												<input
													type="checkbox"
													checked={freeShipping}
													onChange={(e) => setFreeShipping(e.target.checked)}
													className="rounded border-slate-300 text-primary focus:ring-primary"
												/>
												Miễn phí vận chuyển
											</label>
										</div>
									</div>
								</div>
							</section>

							{/* Notes */}
							<section className="rounded-md border border-line">
								<header className="border-b border-line px-4 py-3">
									<p className="text-xs uppercase tracking-wide text-primary font-semibold">Ghi chú</p>
									<h5 className="text-base font-semibold text-slate-900">
										Thông tin nội bộ & ghi chú cho khách
									</h5>
								</header>
								<div className="p-4 space-y-4">
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Ghi chú nội bộ</label>
										<textarea
											value={notes}
											onChange={(e) => setNotes(e.target.value)}
											placeholder="Nhập ghi chú nội bộ..."
											className="w-full input-normal min-h-[100px]"
										/>
									</div>
									<div className="space-y-1.5">
										<label className="text-xs font-semibold text-slate-600">Ghi chú cho khách</label>
										<textarea
											value={customerNote}
											onChange={(e) => setCustomerNote(e.target.value)}
											placeholder="Thông tin gửi khách hàng..."
											className="w-full input-normal min-h-[100px]"
										/>
									</div>
								</div>
							</section>
						</div>

						{/* Right Column: Products, Summary, Actions */}
						<div className="space-y-5 flex flex-col">
							{/* Products */}
							<section className="rounded-md border border-line flex-1 flex flex-col min-h-0">
								<header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 flex-shrink-0">
									<div>
										<p className="text-xs uppercase tracking-wide text-primary font-semibold">
											Sản phẩm
										</p>
										<h5 className="text-base font-semibold text-slate-900">
											Danh sách sản phẩm trong đơn
										</h5>
									</div>
									<div className="flex items-center gap-2">
										<button
											type="button"
											onClick={addOrderItem}
											className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 transition"
										>
											<Plus className="w-4 h-4" />
											Thêm dòng
										</button>
									</div>
								</header>
								<div className="p-4 flex-1 overflow-y-auto custom-scrollbar min-h-0">
									<div className="overflow-x-auto custom-scrollbar">
										<table className="w-full text-xs border border-line rounded-lg overflow-hidden">
											<thead className="bg-slate-50 text-slate-600">
												<tr>
													<th className="px-3 py-2 w-10 text-left font-semibold">#</th>
													<th className="px-3 py-2 text-left font-semibold min-w-[220px]">Sản phẩm</th>
													<th className="px-3 py-2 text-left font-semibold w-32">Đơn giá</th>
													<th className="px-3 py-2 text-left font-semibold w-28">Số lượng</th>
													<th className="px-3 py-2 text-right font-semibold w-32">Thành tiền</th>
													<th className="px-3 py-2 text-center font-semibold w-16">Xoá</th>
												</tr>
											</thead>
											<tbody>
												{orderItems.map((item, index) => (
													<tr
														key={item.id}
														className="border-t border-line even:bg-slate-50/40 text-slate-800"
													>
														<td className="px-3 py-2">
															<span className="rounded-full bg-slate-100 text-slate-600 px-2 py-1 text-[0.7rem] font-semibold">
																{index + 1}
															</span>
														</td>
														<td className="px-3 py-2">
															<DefaultSelectDropdown<typeof availableProductList[0]>
																options={availableProductList}
																value={item.productId ?? null}
																allowClear
																onChange={(opt) => handleSelectProduct(item.id, opt)}
																getLabel={(opt) =>
																	`${opt.name}${opt.unit ? ` · ${opt.unit}` : ""}`
																}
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
																onChange={(value) => updateOrderItem(item.id, "price", value)}
																placeholder="0"
															/>
														</td>
														<td className="px-3 py-2">
															<input
																type="number"
																min={1}
																value={item.quantity}
																onChange={(e) => updateOrderItem(item.id, "quantity", e.target.value)}
																className="input-normal !py-2 !text-xs"
															/>
														</td>
														<td className="px-3 py-2 text-right font-semibold text-slate-900">
															{formatCurrency(item.quantity * item.price)}
														</td>
														<td className="px-3 py-2 text-center">
															<button
																type="button"
																onClick={() => removeOrderItem(item.id)}
																disabled={orderItems.length === 1}
																className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-line text-slate-500 hover:text-red-600 hover:border-red-200 disabled:opacity-40 disabled:cursor-not-allowed transition"
															>
																<Trash size={16} />
															</button>
														</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
								</div>
							</section>

							{/* Summary & Actions */}
							<section className="rounded-md border border-line flex-shrink-0">
								<header className="border-b border-line px-4 py-3">
									<p className="text-xs uppercase tracking-wide text-primary font-semibold">
										Tổng tiền
									</p>
									<h5 className="text-base font-semibold text-slate-900">Chi tiết thanh toán</h5>
								</header>
								<div className="p-4 space-y-3">
									<div className="flex items-center justify-between text-sm">
										<span className="text-slate-600">Tạm tính</span>
										<span className="font-semibold text-slate-900">{formatCurrency(subtotal)}</span>
									</div>
									<div className="flex items-center justify-between text-sm">
										<span className="text-slate-600">Giảm giá</span>
										<span className="font-semibold text-rose-600">- {formatCurrency(discount)}</span>
									</div>
									<div className="flex items-center justify-between text-sm">
										<span className="text-slate-600">Phí vận chuyển</span>
										<span className="font-semibold text-slate-900">{formatCurrency(finalShippingFee)}</span>
									</div>
									<div className="border-t border-line pt-3 flex items-center justify-between">
										<span className="text-sm uppercase text-primary font-semibold">Tổng cộng</span>
										<span className="text-2xl font-bold text-primary">{formatCurrency(totalAmount)}</span>
									</div>
									<div className="flex items-center gap-2 pt-2">
										<button
											type="button"
											onClick={onCancel}
											className="flex-1 px-4 py-2 rounded-md border border-line text-sm font-medium text-slate-600 hover:bg-slate-50 transition"
											disabled={isSubmitting}
										>
											Hủy
										</button>
										<button
											type="button"
											onClick={handleSubmit}
											disabled={isSubmitting}
											className="flex-1 px-4 py-2 rounded-md bg-primary text-white text-sm font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
										>
											{isSubmitting ? "Đang lưu..." : order?.id ? "Cập nhật đơn" : "Tạo đơn hàng"}
										</button>
									</div>
								</div>
							</section>
						</div>
					</div>
				</div>
			</div>
		</div>
	)
})

OrderForm.displayName = "OrderForm"
ModalOrder.displayName = "ModalOrder"

export default ModalOrder

