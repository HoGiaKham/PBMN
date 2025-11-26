"use client"

import { showToast } from "@/components/common/ToastMessage"
import CurrencyInput from "@/components/common/chat/conversation-order/CurrencyInput"
import PhoneInput from "@/components/common/chat/conversation-order/PhoneInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Modal from "@/components/common/modal/Modal"
import clsx from "clsx"
import {
	createOrder,
	formatCreateOrderDto,
	formatUpdateOrderDto,
	ORDER_STATUS_CONFIG,
	OrderType,
	PaymentMethod,
	PaymentMethodOptions,
	updateOrder,
} from "@/features/orders"
import { getOrderById } from "@/features/orders/services/order-service"
import { Order } from "@/features/orders/types/order.types"
import { TelesalesTask } from "@/features/telesales/types"
import { formatCurrency, formatViCurrency } from "@/lib/server"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"
import { useTelesalesTasks } from "../contexts/TelesalesTasksContext"
import { lookupCustomerAndTasks } from "@/features/telesales/services/telesales-task.service"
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
	isGift?: boolean // Hàng tặng kèm - không tính vào tổng đơn hàng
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
	isGift: false,
})

// Skeleton Components
function OrderFormSkeleton() {
	return (
		<div className="overflow-hidden">
			<div className="p-4 w-[90vw] overflow-y-hidden">
				<div className="h-full grid grid-cols-[460px_1fr] gap-0 bg-white">
					{/* Column 1: Customer info skeleton */}
					<div className="h-[70vh] flex flex-col min-h-0 overflow-y-scroll custom-scrollbar rounded-l-md border border-r-0 border-line">
						<section className="border-r border-line">
							<header className="flex items-center justify-between border-b border-line px-4 py-3">
								<div>
									<div className="h-2.5 w-20 bg-slate-200 rounded animate-pulse mb-1.5" />
									<div className="h-3 w-40 bg-slate-200 rounded animate-pulse" />
								</div>
							</header>
							<div className="p-4 space-y-4">
								{/* Customer fields skeleton */}
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-1.5">
										<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
									<div className="space-y-1.5">
										<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-1.5">
										<div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
									<div className="space-y-1.5">
										<div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
								</div>
								<div className="space-y-1.5">
									<div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
									<div className="h-9 bg-slate-200 rounded animate-pulse" />
								</div>
								<div className="grid grid-cols-3 gap-4">
									<div className="space-y-1.5">
										<div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
									<div className="space-y-1.5">
										<div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
									<div className="space-y-1.5">
										<div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
								</div>
								<div className="border-t border-line pt-4 space-y-4">
									<div className="space-y-1.5">
										<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
										<div className="h-24 bg-slate-200 rounded animate-pulse" />
									</div>
									<div className="space-y-1.5">
										<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
										<div className="h-24 bg-slate-200 rounded animate-pulse" />
									</div>
								</div>
							</div>
						</section>
					</div>

					{/* Column 2: Right side skeleton - Products (top) + Payment & Summary (bottom grid) */}
					<div className="h-[70vh] flex flex-col rounded-r-md border border-line border-l-0">
						{/* Products skeleton - Top */}
						<div className="flex-1 min-h-0 flex flex-col border-b border-line">
							<section className="h-full overflow-y-hidden flex flex-col">
								<header className="flex items-center justify-between border-b border-line px-4 py-3 flex-shrink-0">
									<div>
										<div className="h-2.5 w-16 bg-slate-200 rounded animate-pulse mb-1.5" />
										<div className="h-3 w-36 bg-slate-200 rounded animate-pulse" />
									</div>
									<div className="h-8 w-32 bg-slate-200 rounded animate-pulse" />
								</header>
								<div className="flex-1 overflow-y-auto custom-scrollbar p-4">
									<div className="space-y-3">
										{[1, 2, 3].map((i) => (
											<div key={i} className="h-16 bg-slate-200 rounded animate-pulse" />
										))}
									</div>
								</div>
							</section>
						</div>

						{/* Payment & Summary skeleton - Bottom Grid */}
						<div className="grid grid-cols-2 gap-0 flex-shrink-0 border-t border-line">
							{/* Payment skeleton - Left */}
							<div className="flex flex-col border-r border-line">
								<header className="border-b border-line px-4 py-3 flex-shrink-0">
									<div className="h-2.5 w-28 bg-slate-200 rounded animate-pulse mb-1.5" />
									<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
								</header>
								<div className="p-4 space-y-4 flex-1">
									<div className="space-y-1.5">
										<div className="h-3 w-28 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
									<div className="space-y-1.5">
										<div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
									<div className="space-y-1.5">
										<div className="h-3 w-28 bg-slate-200 rounded animate-pulse" />
										<div className="h-9 bg-slate-200 rounded animate-pulse" />
									</div>
								</div>
							</div>

							{/* Summary skeleton - Right */}
							<div className="flex flex-col">
								<header className="border-b border-line px-4 py-3 flex-shrink-0">
									<div className="h-2.5 w-20 bg-slate-200 rounded animate-pulse mb-1.5" />
									<div className="h-3 w-28 bg-slate-200 rounded animate-pulse" />
								</header>
								<div className="p-4 space-y-3 flex-1 flex flex-col">
									<div className="space-y-3">
										<div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
										<div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
										<div className="h-4 w-full bg-slate-200 rounded animate-pulse" />
										<div className="h-8 w-full bg-slate-200 rounded animate-pulse mt-3" />
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
			<div className="p-3 border-t border-line">
				<div className="flex items-center justify-end gap-2">
					<div className="h-9 w-20 bg-slate-200 rounded-df animate-pulse" />
					<div className="h-9 w-32 bg-slate-200 rounded-df animate-pulse" />
				</div>
			</div>
		</div>
	)
}

const ModalOrder = memo(({ task, isOpen, onClose, onCreated }: ModalOrderProps) => {
	const [order, setOrder] = useState<Order | null>(null)
	const [loadingOrder, setLoadingOrder] = useState(false)
	const [isInitializing, setIsInitializing] = useState(true)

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
					setIsInitializing(false)
				})
		} else {
			setOrder(null)
			// Delay để hiển thị skeleton một chút
			setTimeout(() => setIsInitializing(false), 300)
		}
	}, [isOpen, task?.orderId])

	const title = task
		? task.orderId
			? `Chỉnh sửa đơn hàng - ${task.customerName || task.phone || "Khách hàng"}`
			: `Tạo đơn hàng - ${task.customerName || task.phone || "Khách hàng"}`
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
			{isInitializing || loadingOrder ? (
				<OrderFormSkeleton />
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
	const { updateTask } = useTelesalesTasks()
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

	// Customer lookup state
	const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
	const [lookupCustomers, setLookupCustomers] = useState<Array<{ id: string; name?: string; phones?: any[] }>>([])
	const [isLookingUpCustomer, setIsLookingUpCustomer] = useState(false)
	const [showCustomerSelector, setShowCustomerSelector] = useState(false)
	const [isInitialLoad, setIsInitialLoad] = useState(true)

	// Load customer ngay khi modal mở
	useEffect(() => {
		if (!task) return

		const initialPhone = task.phone || task.customer?.phones?.[0]?.national || task.customer?.phones?.[0]?.international || ""
		if (initialPhone && initialPhone.trim().length >= 10) {
			setIsLookingUpCustomer(true)
			setIsInitialLoad(true)
			const metadata = task.metadata as any
			const params: {
				phone?: string
				psid?: string
				conversationId?: string
			} = { phone: initialPhone }

			if (metadata?.psid) {
				params.psid = metadata.psid
			}
			if (metadata?.conversationId) {
				params.conversationId = metadata.conversationId
			}

			lookupCustomerAndTasks(params)
				.then((result) => {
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
						const selectedCustomer = customers[0]
						if (selectedCustomer.name) setName(selectedCustomer.name)
						if (selectedCustomer.phones && selectedCustomer.phones.length > 0) {
							const firstPhone = selectedCustomer.phones[0]
							setPhone(firstPhone.national || firstPhone.international || initialPhone)
						}
					} else if (task.customerId) {
						const matchingCustomer = customers.find(c => c.id === task.customerId)
						if (matchingCustomer) {
							setSelectedCustomerId(matchingCustomer.id)
							if (matchingCustomer.name) setName(matchingCustomer.name)
							if (matchingCustomer.phones && matchingCustomer.phones.length > 0) {
								const firstPhone = matchingCustomer.phones[0]
								setPhone(firstPhone.national || firstPhone.international || initialPhone)
							}
						} else {
							setSelectedCustomerId(null)
						}
					} else {
						setSelectedCustomerId(null)
					}
				})
				.catch((error) => {
					console.error("Failed to lookup customer:", error)
					setLookupCustomers([])
					setShowCustomerSelector(true)
				})
				.finally(() => {
					setIsLookingUpCustomer(false)
					setIsInitialLoad(false)
				})
		} else {
			setIsInitialLoad(false)
		}
	}, [task])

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

	// Lookup customer khi phone thay đổi
	useEffect(() => {
		if (!phone || phone.trim().length < 10) {
			setLookupCustomers([])
			setShowCustomerSelector(false)
			setSelectedCustomerId(null)
			return
		}

		const timeoutId = setTimeout(async () => {
			setIsLookingUpCustomer(true)
			try {
				const metadata = task.metadata as any
				const params: {
					phone?: string
					psid?: string
					conversationId?: string
				} = { phone }

				if (metadata?.psid) {
					params.psid = metadata.psid
				}
				if (metadata?.conversationId) {
					params.conversationId = metadata.conversationId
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
				setShowCustomerSelector(true) // Luôn hiển thị để có option "Tạo mới"

				// Tự động chọn customer nếu:
				// 1. Chỉ có 1 customer, HOẶC
				// 2. Customer trùng với task.customerId
				if (customers.length === 1) {
					setSelectedCustomerId(customers[0].id)
					const selectedCustomer = customers[0]
					if (selectedCustomer.name) setName(selectedCustomer.name)
					if (selectedCustomer.phones && selectedCustomer.phones.length > 0) {
						const firstPhone = selectedCustomer.phones[0]
						setPhone(firstPhone.national || firstPhone.international || phone)
					}
				} else if (task.customerId) {
					// Tìm customer trùng với task.customerId
					const matchingCustomer = customers.find(c => c.id === task.customerId)
					if (matchingCustomer) {
						setSelectedCustomerId(matchingCustomer.id)
						if (matchingCustomer.name) setName(matchingCustomer.name)
						if (matchingCustomer.phones && matchingCustomer.phones.length > 0) {
							const firstPhone = matchingCustomer.phones[0]
							setPhone(firstPhone.national || firstPhone.international || phone)
						}
					} else {
						setSelectedCustomerId(null)
					}
				} else {
					setSelectedCustomerId(null)
				}
			} catch (error) {
				console.error("Failed to lookup customer:", error)
				setLookupCustomers([])
				setShowCustomerSelector(true) // Vẫn hiển thị để có option "Tạo mới"
			} finally {
				setIsLookingUpCustomer(false)
			}
		}, 500) // Debounce 500ms

		return () => clearTimeout(timeoutId)
	}, [phone, task.metadata, task.customerId])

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
			setSelectedCustomerId(order.customerId || null)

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
							isGift: (item as any)?.isGift || false,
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
			setAddress(task?.order?.shippingAddress?.address || "")
			setCity(task?.order?.shippingAddress?.city || "")
			setState(task?.order?.shippingAddress?.state || "")
			setPostalCode(task?.order?.shippingAddress?.postalCode || "")
			setCountry(task?.order?.shippingAddress?.country || "VN")

			// Bắt đầu với 1 empty order item, user sẽ chọn product từ availableProductList
			setOrderItems([createEmptyProduct()])
			setDiscount(Number(task?.order?.discount) || 0)
			setShippingFee(Number(task?.order?.shippingFee) || 0)
			setFreeShipping(Number(task?.order?.shippingFee) === 0 ? true : false)
			setPaymentMethod(task?.order?.paymentMethod || PaymentMethod.COD)
			setNotes(task?.order?.notes || "")
			setCustomerNote(task?.order?.customerNote || "")
		}
	}, [task, order, taskPhoneVariants, productMap])

	const subtotal = useMemo(() => {
		return orderItems.reduce((sum, item) => {
			// Không tính hàng tặng kèm vào subtotal
			if (item.isGift) {
				return sum
			}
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
				if (field === "isGift") {
					return { ...item, isGift: Boolean(value) }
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
					customerId: selectedCustomerId || (task.customerId ?? undefined), // Ưu tiên selectedCustomerId
				})
				const updatedOrder = await updateOrder(order.id, updateDto)

				showToast({
					type: "SUCCESS",
					status: "success",
					title: "Cập nhật đơn hàng thành công",
					content: `Đã cập nhật đơn hàng #${updatedOrder.orderNumber} cho ${task.customerName || task.phone}`,
				})

				// Update task trong context với order object từ response (không cần gọi thêm API)
				// Map Order sang format mà TelesalesTask.order cần
				updateTask({
					...task,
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
			} else {
				// Tạo order mới
				const dto = formatCreateOrderDto({
					formData,
					customerId: selectedCustomerId || (task.customerId ?? undefined), // Ưu tiên selectedCustomerId
					taskId: task.id, // Truyền taskId để backend update task.orderId
					orderType: OrderType.PHONE,
				})
				const createdOrder = await createOrder(dto)

				showToast({
					type: "SUCCESS",
					status: "success",
					title: "Tạo đơn hàng thành công",
					content: `Đã tạo đơn hàng cho ${task.customerName || task.phone}`,
				})

				// Update task trong context với orderId và order object từ response (không cần gọi thêm API)
				// Map Order sang format mà TelesalesTask.order cần
				updateTask({
					...task,
					orderId: createdOrder.id,
					order: {
						id: createdOrder.id,
						orderNumber: createdOrder.orderNumber,
						orderStatus: createdOrder.orderStatus,
						items: createdOrder.items?.map(item => ({
							id: item.id,
							title: item.title,
							quantity: item.quantity,
							price: item.price,
							total: item.total,
						})),
					},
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
		updateTask,
		selectedCustomerId,
	])

	return (
		<div className="overflow-hidden bg-slate-100">
			<div className="p-4 w-[90vw] overflow-y-hidden">
				<div className="h-[80vh] grid grid-cols-[1fr_2fr] gap-0 bg-white">
					{/* Column 1: Customer info, Notes */}
					<div className="h-[80vh] flex flex-col min-h-0 overflow-y-scroll custom-scrollbar rounded-l-md border border-r-0 border-line">
						{/* Customer info & Notes */}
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
								{(isInitialLoad || isLookingUpCustomer) && (
									<div className="space-y-2">
										<div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
										<div className="space-y-2">
											<div className="h-16 bg-slate-200 rounded-df animate-pulse" />
											<div className="h-10 bg-slate-200 rounded-df animate-pulse" />
										</div>
									</div>
								)}
								{!isInitialLoad && showCustomerSelector && (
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
																if (customer.name) setName(customer.name)
																if (customer.phones && customer.phones.length > 0) {
																	const firstPhone = customer.phones[0]
																	setPhone(firstPhone.national || firstPhone.international || phone)
																}
															}}
															className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${selectedCustomerId === customer.id ? "bg-primary/5 border-l-2 border-l-primary" : ""
																}`}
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

								{isInitialLoad || isLookingUpCustomer ? (
									<>
										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											<div className="space-y-1.5">
												<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
												<div className="h-9 bg-slate-200 rounded animate-pulse" />
											</div>
											<div className="space-y-1.5">
												<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
												<div className="h-9 bg-slate-200 rounded animate-pulse" />
											</div>
										</div>
										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											<div className="space-y-1.5">
												<div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
												<div className="h-9 bg-slate-200 rounded animate-pulse" />
											</div>
											<div className="space-y-1.5">
												<div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
												<div className="h-9 bg-slate-200 rounded animate-pulse" />
											</div>
										</div>
										<div className="space-y-1.5">
											<div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
											<div className="h-9 bg-slate-200 rounded animate-pulse" />
										</div>
										<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
											<div className="space-y-1.5">
												<div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
												<div className="h-9 bg-slate-200 rounded animate-pulse" />
											</div>
											<div className="space-y-1.5">
												<div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
												<div className="h-9 bg-slate-200 rounded animate-pulse" />
											</div>
											<div className="space-y-1.5">
												<div className="h-3 w-24 bg-slate-200 rounded animate-pulse" />
												<div className="h-9 bg-slate-200 rounded animate-pulse" />
											</div>
										</div>
										{/* Notes skeleton */}
										<div className="border-t border-line pt-4 space-y-4">
											<div className="space-y-1.5">
												<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
												<div className="h-24 bg-slate-200 rounded animate-pulse" />
											</div>
											<div className="space-y-1.5">
												<div className="h-3 w-32 bg-slate-200 rounded animate-pulse" />
												<div className="h-24 bg-slate-200 rounded animate-pulse" />
											</div>
										</div>
									</>
								) : (
									<>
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

										{/* Notes */}
										<div className="border-t border-line pt-4 space-y-4">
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
									</>
								)}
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
												{orderItems.map((item, index) => (
													<tr
														key={item.id}
														className="group border-t border-line even:bg-slate-50/40 text-slate-800"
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
																	`${opt.name}${opt.unit ? ` - ${opt.unit}` : ""}`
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
														<td className="px-3 py-2 text-center">
															<input
																type="checkbox"
																checked={item.isGift || false}
																onChange={(e) => updateOrderItem(item.id, "isGift", e.target.checked)}
																className="rounded border-slate-300 text-primary focus:ring-primary cursor-pointer"
																title="Hàng tặng kèm - không tính vào tổng đơn hàng"
															/>
														</td>
														<td className="px-3 py-2 text-right text-[0.85rem] font-semibold text-slate-900">
															{item.isGift ? (
																<span className="text-slate-400 line-through">{formatViCurrency(item.quantity * item.price)}</span>
															) : (
																formatViCurrency(item.quantity * item.price)
															)}
														</td>
														<td className="px-3 py-2 flex items-center justify-center">
															<button
																type="button"
																onClick={(e) => {
																	e.stopPropagation()
																	removeOrderItem(item.id)
																}}
																className="inline-flex items-center justify-center p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
																title="Xóa sản phẩm"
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
									<div className="text-[0.8rem] font-semibold text-slate-900 flex items-center gap-1">
										<span className="text-slate-600">Trạng thái:</span>
										<p className="text-slate-900 border border-line rounded-full px-3 py-0.5 text-[0.8rem] font-semibold flex items-center gap-1 justify-center">
											{ORDER_STATUS_CONFIG[order?.orderStatus as keyof typeof ORDER_STATUS_CONFIG]?.label}
										</p>
									</div>
								</header>
								<div className="p-4 space-y-3 flex-1 flex flex-col">
									<div className="flex-1 space-y-3">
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
						{isSubmitting ? "Đang lưu..." : order?.id ? "Cập nhật đơn" : "Tạo đơn hàng"}
					</button>
				</div>
			</div>
		</div>
	)
})

OrderForm.displayName = "OrderForm"
ModalOrder.displayName = "ModalOrder"

export default ModalOrder

