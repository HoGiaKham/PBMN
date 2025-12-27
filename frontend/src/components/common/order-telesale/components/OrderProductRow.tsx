"use client"

import { memo, useState, useEffect, useMemo, useRef } from "react"
import CurrencyInput from "@/components/common/form/CurrencyInput"
import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { formatViCurrency } from "@/lib/server"
import { LuTrash2 as Trash } from "react-icons/lu"
import { useFormContext, useWatch } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import type { ProductInFlow, AttributeDto } from "../types"

interface OrderProductRowProps {
	index: number
	availableProducts: ProductInFlow[]
	onUpdateItem: (index: number, field: keyof OrderFormSchema["items"][0], value: any) => void
	onSelectProduct: (
		index: number,
		product: ProductInFlow | null,
	) => void
	onSelectVariant?: (index: number, variantId: string | null) => void
	onRemoveItem: (index: number) => void
	disabled?: boolean
}

/**
 * Component hiển thị 1 dòng sản phẩm trong đơn hàng
 * Sử dụng getValues để đọc form state thay vì nhận item từ props
 * Dùng state để quản lý selectedProduct thay vì find
 */
export const OrderProductRow = memo(function OrderProductRow({
	index,
	availableProducts,
	onUpdateItem,
	onSelectProduct,
	onSelectVariant,
	onRemoveItem,
	disabled = false,
}: OrderProductRowProps) {
	// Lấy control từ form context
	const { control } = useFormContext<OrderFormSchema>()

	// Watch item từ form state để tự động re-render khi thay đổi
	const item = useWatch({ control, name: `items.${index}` as any })

	// State để lưu selectedProduct thay vì dùng find
	const [selectedProduct, setSelectedProduct] = useState<ProductInFlow | null>(null)
	// State để lưu selected attribute values: { attributeId: attributeValueId }
	const [selectedAttributeValues, setSelectedAttributeValues] = useState<Record<string, string>>({})
	// Ref để track đã load variant từ order chưa (chỉ load 1 lần)
	const hasLoadedVariantFromOrderRef = useRef(false)

	// Update selectedProduct khi productId thay đổi
	useEffect(() => {
		if (!item?.productId) {
			setSelectedProduct(null)
			setSelectedAttributeValues({})
			hasLoadedVariantFromOrderRef.current = false
			// Clear subtitle khi clear product
			onUpdateItem(index, "subtitle", "")
			return
		}
		const product = availableProducts.find((p) => p.productId === item.productId)
		if (product) {
			setSelectedProduct(product)
			// Reset selected attributes khi đổi product
			setSelectedAttributeValues({})
			hasLoadedVariantFromOrderRef.current = false
			// Clear subtitle khi đổi product (sẽ được set lại khi chọn variant)
			onUpdateItem(index, "subtitle", "")
		} else {
			setSelectedProduct(null)
			setSelectedAttributeValues({})
			hasLoadedVariantFromOrderRef.current = false
			onUpdateItem(index, "subtitle", "")
		}
	}, [item?.productId, availableProducts, index, onUpdateItem])

	// Load variant từ order khi có variantId (chỉ load 1 lần)
	useEffect(() => {
		// Chỉ load khi:
		// 1. Có variantId trong item (load từ order)
		// 2. Đã có selectedProduct
		// 3. Chưa load lần nào (hasLoadedVariantFromOrderRef.current === false)
		if (
			item?.variantId &&
			selectedProduct &&
			!hasLoadedVariantFromOrderRef.current &&
			selectedProduct.variants &&
			selectedProduct.attributes
		) {
			// Tìm variant từ variantId
			const variant = selectedProduct.variants.find((v) => v.id === item.variantId)
			if (variant) {
				// Map variant về selectedAttributeValues
				const attributeValueMap: Record<string, string> = {}

				// Nếu variant có options (mapping rõ ràng)
				if (variant.options && variant.options.length > 0) {
					variant.options.forEach((option) => {
						attributeValueMap[option.attributeId] = option.attributeValueId
					})
				} else if (variant.attributeValueIds && variant.attributeValueIds.length > 0 && selectedProduct.attributes) {
					// Nếu không có options, dùng attributeValueIds và match với attributes
					// Cần match attributeValueIds với các attribute values
					selectedProduct.attributes.forEach((attribute) => {
						// Tìm attribute value ID trong variant.attributeValueIds mà thuộc về attribute này
						const matchingValue = attribute.values.find((value) =>
							variant.attributeValueIds.includes(value.id),
						)
						if (matchingValue) {
							attributeValueMap[attribute.id] = matchingValue.id
						}
					})
				}

				// Set selectedAttributeValues nếu có data
				if (Object.keys(attributeValueMap).length > 0) {
					setSelectedAttributeValues(attributeValueMap)
					hasLoadedVariantFromOrderRef.current = true
				}
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [item?.variantId, selectedProduct])

	// Guard clause: nếu item chưa tồn tại, không render
	if (!item) {
		return null
	}

	// Tính toán variant dựa trên selected attributes
	const matchedVariant = useMemo(() => {
		if (!selectedProduct?.variants || !selectedProduct.attributes) return null
		if (selectedProduct.attributes.length === 0) return null

		// Check xem đã chọn đủ tất cả attributes chưa
		const allAttributesSelected = selectedProduct.attributes.every(
			(attr) => selectedAttributeValues[attr.id],
		)

		if (!allAttributesSelected) return null

		// Tìm variant match với selected attributes
		return selectedProduct.variants.find((variant) => {
			// Check xem variant có match với tất cả selected attribute values không
			return selectedProduct.attributes!.every((attr) => {
				const selectedValueId = selectedAttributeValues[attr.id]
				return variant.attributeValueIds.includes(selectedValueId)
			})
		}) || null
	}, [selectedProduct, selectedAttributeValues])

	// Update variantId và subtitle khi matchedVariant thay đổi
	useEffect(() => {
		if (matchedVariant && onSelectVariant) {
			onSelectVariant(index, matchedVariant.id)
			// Update price từ variant
			onUpdateItem(index, "price", matchedVariant.price)
			// Update subtitle với variant name
			onUpdateItem(index, "subtitle", matchedVariant.name || "")
		} else if (!matchedVariant && onSelectVariant && selectedProduct?.attributes && selectedProduct.attributes.length > 0) {
			// Clear variantId và subtitle nếu không match (khi đang chọn attributes nhưng chưa đủ)
			onSelectVariant(index, null)
			onUpdateItem(index, "subtitle", "")
		}
	}, [matchedVariant, index, onSelectVariant, onUpdateItem, selectedProduct])

	return (
		<tr
			key={`item-${index}`}
			className="group border-t border-line even:bg-slate-50/40 text-slate-800"
		>
			<td className="px-3 py-2">
				<span className="rounded-full bg-slate-100 text-slate-600 px-2 py-1 text-[0.7rem] font-semibold">
					{index + 1}
				</span>
			</td>
			<td className="px-3 py-2">
				<div className="space-y-2">
					{/* Product Selection */}
					<DefaultSelectDropdown
						options={availableProducts}
						value={item.productId ? item.productId : null}
						onChange={(product) => {
							onSelectProduct(index, product)
							// Clear variant khi đổi product
							if (onSelectVariant) {
								onSelectVariant(index, null)
							}
							// Clear subtitle khi đổi product
							onUpdateItem(index, "subtitle", "")
							// Set selectedProduct vào state
							if (product) {
								setSelectedProduct(product)
								setSelectedAttributeValues({})
							} else {
								setSelectedProduct(null)
								setSelectedAttributeValues({})
							}
						}}
						getLabel={(opt) => `${opt.productName || ""}${opt.unit ? ` - ${opt.unit}` : ""}`}
						getValue={(opt) => opt.productId}
						placeholder="Chọn sản phẩm"
						buttonClassName="!py-2 !text-xs !rounded-md"
						dropdownClassName="!min-w-[280px]"
						optionTextClassName="text-xs"
						usePortal={true}
						disabled={disabled}
					/>
					{/* Attribute Selection - render danh sách attribute, mỗi attribute 1 dropdown */}
					{selectedProduct?.attributes && selectedProduct.attributes.length > 0 && (
						<div className="grid grid-cols-1 md:grid-cols-2 gap-2">
							{selectedProduct.attributes.map((attribute: AttributeDto) => (
								<DefaultSelectDropdown
									key={attribute.id}
									options={attribute.values}
									value={selectedAttributeValues[attribute.id] || null}
									allowClear
									onChange={(value) => {
										setSelectedAttributeValues((prev) => ({
											...prev,
											[attribute.id]: value?.id || "",
										}))
									}}
									label={attribute.name}
									getLabel={(opt) => opt.value}
									getValue={(opt) => opt.id}
									placeholder={`Chọn ${attribute.name}`}
									buttonClassName="!py-2 !text-xs !rounded-md"
									dropdownClassName="!min-w-[200px]"
									optionTextClassName="text-xs"
									usePortal={true}
									disabled={disabled || !item.productId}
								/>
							))}
						</div>
					)}
					{/* Variant Selection - comment tạm lại
					{hasAttributes(item.productId) && onSelectVariant && (
						<DefaultSelectDropdown
							options={availableVariants}
							value={item.variantId || null}
							allowClear
							onChange={(variant) => {
								onSelectVariant(index, variant?.id || null)
								if (variant) {
									// Update price từ variant
									onUpdateItem(index, "price", variant.price)
								}
							}}
							getLabel={(variant) =>
								variant.name || variant.sku || `Variant ${variant.id.slice(0, 8)}`
							}
							getValue={(variant) => variant.id}
							placeholder="Chọn biến thể"
							buttonClassName="!py-2 !text-xs !rounded-md"
							dropdownClassName="!min-w-[200px]"
							optionTextClassName="text-xs"
							usePortal={true}
							disabled={disabled || !item.productId}
						/>
					)}
					*/}
				</div>
			</td>
			<td className="px-3 py-2">
				<CurrencyInput
					value={item.price}
					onChange={(value) => onUpdateItem(index, "price", value)}
					placeholder="0"
					disabled={disabled}
				/>
			</td>
			<td className="px-3 py-2">
				<input
					type="number"
					min={1}
					value={item.quantity}
					onChange={(e) => onUpdateItem(index, "quantity", Number(e.target.value))}
					className="input-normal !py-2 !text-xs"
					disabled={disabled}
				/>
			</td>
			<td className="px-3 py-2 text-center">
				<DefaultCheckbox
					checked={!!item.isGift}
					onChange={(checked) => onUpdateItem(index, "isGift", checked)}
					title="Hàng tặng kèm - không tính vào tổng đơn hàng"
					disabled={disabled}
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
					onClick={() => onRemoveItem(index)}
					disabled={disabled}
					className="inline-flex items-center justify-center p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
					title="Xóa sản phẩm"
				>
					<Trash size={16} />
				</button>
			</td>
		</tr>
	)
})

OrderProductRow.displayName = "OrderProductRow"

