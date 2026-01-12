"use client"

import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"
import {
	getProductAccessories,
	bulkUpsertProductAccessories,
	deleteProductAccessory,
	getProductVariants,
} from "@/features/products"
import type {
	ProductAccessory,
	ProductAccessoryItemDto,
} from "@/features/products/types/product-accessory.types"
import type { Product } from "@/features/products/types/product.types"
import type { ProductVariant } from "@/features/products/types/product-variant.types"
import { PRODUCTS_KEY, PRODUCT_VARIANTS_KEY } from "@/lib/constants"
import { getAllProducts } from "@/features/products"
import { queryClientParams } from "@/lib/server"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState } from "react"
import { LuPlus, LuSave, LuTrash2 } from "react-icons/lu"
import { formatViCurrency } from "@/lib/server"

interface ProductAccessoryFormProps {
	product: Product
}

interface AccessoryRow {
	id?: string // accessoryId nếu là accessory hiện có
	tempId: string // ID tạm cho row mới
	accessoryProductId: string | null
	accessoryVariantId: string | null
	quantity: number
	displayOrder: number
	note?: string
	isSaving?: boolean
}

export default function ProductAccessoryForm({
	product,
}: ProductAccessoryFormProps) {
	const queryClient = useQueryClient()
	const [selectedMainVariantId, setSelectedMainVariantId] = useState<string | null>(null)
	const [accessoryRows, setAccessoryRows] = useState<AccessoryRow[]>([])
	const [isSaving, setIsSaving] = useState(false)

	// Load variants của main product
	const { data: mainProductVariants = [] } = useQuery({
		queryKey: [PRODUCT_VARIANTS_KEY, product.id],
		queryFn: () => getProductVariants(product.id),
		...queryClientParams,
		enabled: !!product.id,
	})

	// Fetch all products for selection
	const { data: allProductsData } = useQuery({
		queryKey: [PRODUCTS_KEY, { page: 1, limit: 1000 }],
		queryFn: () => getAllProducts({ page: 1, limit: 1000 }),
		...queryClientParams,
	})

	const availableProducts = useMemo(() => {
		if (!allProductsData?.data) return []
		return allProductsData.data.filter(
			(p) => p.id !== product.id,
		)
	}, [allProductsData, product.id])

	// Get unique product IDs that need variants loaded
	const productIdsNeedingVariants = useMemo(() => {
		const ids = accessoryRows
			.map((row) => row.accessoryProductId)
			.filter((id): id is string => id !== null)
		return [...new Set(ids)]
	}, [accessoryRows])

	// Load variants for all selected accessory products
	const variantsQueries = useQuery({
		queryKey: [PRODUCT_VARIANTS_KEY, "accessories", productIdsNeedingVariants],
		queryFn: async () => {
			const variantsMap: Record<string, ProductVariant[]> = {}
			await Promise.all(
				productIdsNeedingVariants.map(async (productId) => {
					try {
						const variants = await getProductVariants(productId)
						variantsMap[productId] = variants
					} catch (error) {
						variantsMap[productId] = []
					}
				}),
			)
			return variantsMap
		},
		...queryClientParams,
		enabled: productIdsNeedingVariants.length > 0,
	})

	const variantsMap = variantsQueries.data || {}

	// Fetch existing accessories (theo mainVariantId nếu có, nếu không thì theo mainProductId)
	const {
		data: existingAccessories = [],
		isLoading: isLoadingAccessories,
		refetch: refetchAccessories,
	} = useQuery({
		queryKey: ["product-accessories", product.id, selectedMainVariantId],
		queryFn: () => getProductAccessories(product.id, selectedMainVariantId || undefined),
		...queryClientParams,
		enabled: !!product.id,
	})

	// Load existing accessories into rows khi variant thay đổi
	useEffect(() => {
		const loadedRows: AccessoryRow[] = existingAccessories.map(
			(accessory, index) => ({
				id: accessory.id,
				tempId: `existing-${accessory.id}`,
				accessoryProductId: accessory.accessoryProductId,
				accessoryVariantId: accessory.accessoryVariantId || null,
				quantity: accessory.quantity,
				displayOrder: accessory.displayOrder,
				note: accessory.note || undefined,
				isSaving: false,
			}),
		)
		setAccessoryRows(loadedRows)
	}, [existingAccessories])

	const handleAddRow = useCallback(() => {
		const newRow: AccessoryRow = {
			tempId: `new-${Date.now()}`,
			accessoryProductId: null,
			accessoryVariantId: null,
			quantity: 1,
			displayOrder: accessoryRows.length,
			note: "",
			isSaving: false,
		}
		setAccessoryRows([...accessoryRows, newRow])
	}, [accessoryRows])

	const handleRemoveRow = useCallback(
		(tempId: string) => {
			setAccessoryRows(accessoryRows.filter((row) => row.tempId !== tempId))
		},
		[accessoryRows],
	)

	const handleUpdateRow = useCallback(
		(tempId: string, updates: Partial<AccessoryRow>) => {
			setAccessoryRows(
				accessoryRows.map((row) =>
					row.tempId === tempId ? { ...row, ...updates } : row,
				),
			)
		},
		[accessoryRows],
	)

	const bulkUpsertMutation = useMutation({
		mutationFn: (dto: { mainVariantId?: string; accessories: ProductAccessoryItemDto[] }) =>
			bulkUpsertProductAccessories(product.id, dto),
		onSuccess: () => {
			showToast({
				status: "success",
				title: "Lưu sản phẩm đi kèm thành công",
			})
			queryClient.invalidateQueries({
				queryKey: ["product-accessories", product.id],
			})
			refetchAccessories()
		},
		onError: (error: any) => {
			showToast({
				status: "failed",
				title: "Lưu sản phẩm đi kèm thất bại",
				content: error?.message || "Vui lòng thử lại",
			})
		},
	})

	const deleteMutation = useMutation({
		mutationFn: (accessoryId: string) =>
			deleteProductAccessory(product.id, accessoryId),
		onSuccess: () => {
			showToast({
				status: "success",
				title: "Xóa sản phẩm đi kèm thành công",
			})
			queryClient.invalidateQueries({
				queryKey: ["product-accessories", product.id],
			})
			refetchAccessories()
		},
		onError: (error: any) => {
			showToast({
				status: "failed",
				title: "Xóa sản phẩm đi kèm thất bại",
				content: error?.message || "Vui lòng thử lại",
			})
		},
	})

	const handleSave = useCallback(async () => {
		// Validate all rows
		const invalidRows = accessoryRows.filter(
			(row) => !row.accessoryProductId,
		)
		if (invalidRows.length > 0) {
			showToast({
				status: "failed",
				title: "Vui lòng chọn sản phẩm đi kèm cho tất cả các dòng",
			})
			return
		}

		// Check for duplicate combinations (same product + same variant)
		const combinations = new Set<string>()
		for (const row of accessoryRows) {
			if (!row.accessoryProductId) continue
			const key = `${row.accessoryProductId}-${row.accessoryVariantId || "null"}`
			if (combinations.has(key)) {
				showToast({
					status: "failed",
					title: "Không được trùng lặp sản phẩm/variant đi kèm",
					content: "Mỗi sản phẩm/variant chỉ có thể được thêm một lần",
				})
				return
			}
			combinations.add(key)
		}

		setIsSaving(true)
		try {
			const accessories: ProductAccessoryItemDto[] = accessoryRows.map(
				(row) => ({
					accessoryProductId: row.accessoryProductId!,
					accessoryVariantId: row.accessoryVariantId || undefined,
					quantity: row.quantity,
					displayOrder: row.displayOrder,
					note: row.note || undefined,
				}),
			)

			await bulkUpsertMutation.mutateAsync({
				mainVariantId: selectedMainVariantId || undefined,
				accessories,
			})
			// Reset rows after successful save
			setAccessoryRows([])
		} catch (error) {
			// Error handled by mutation
		} finally {
			setIsSaving(false)
		}
	}, [accessoryRows, bulkUpsertMutation, selectedMainVariantId])

	const handleDeleteExisting = useCallback(
		async (accessoryId: string) => {
			if (!confirm("Bạn có chắc chắn muốn xóa sản phẩm đi kèm này?")) {
				return
			}
			await deleteMutation.mutateAsync(accessoryId)
			// Remove from rows
			setAccessoryRows(
				accessoryRows.filter((row) => row.id !== accessoryId),
			)
		},
		[accessoryRows, deleteMutation],
	)

	const getSelectedProduct = useCallback(
		(productId: string | null) => {
			if (!productId || !allProductsData?.data) return null
			return allProductsData.data.find((p) => p.id === productId)
		},
		[allProductsData],
	)

	const selectedMainVariant = useMemo(() => {
		if (!selectedMainVariantId) return null
		return mainProductVariants.find((v) => v.id === selectedMainVariantId)
	}, [selectedMainVariantId, mainProductVariants])

	if (isLoadingAccessories) {
		return (
			<div className="text-center py-8">Đang tải danh sách sản phẩm đi kèm...</div>
		)
	}

	return (
		<div className="bg-white rounded-df border border-line p-3 space-y-3">
			<div className="flex items-center justify-between gap-2">
				<h6 className="text-sm font-semibold text-slate-700">
					Sản phẩm đi kèm
				</h6>
				<div className="flex gap-2">
					<Button
						onClick={handleAddRow}
						size="sm"
						variant="primary"
					>
						<LuPlus size={14} />
						Thêm sản phẩm
					</Button>
					<Button
						onClick={handleSave}
						size="sm"
						variant="primary"
						disabled={isSaving || accessoryRows.length === 0}
					>
						<LuSave size={14} />
						{isSaving ? "Đang lưu..." : "Lưu tất cả"}
					</Button>
				</div>
			</div>

			{/* Variant Selection */}
			{mainProductVariants.length > 0 && (
				<div className="border border-line rounded-df p-3 bg-slate-50">
					<label className="block text-xs font-semibold text-slate-700 mb-2">
						Chọn biến thể sản phẩm chính:
					</label>
					<DefaultSelectDropdown
						options={[
							{ value: null, label: "Sản phẩm chính (không chọn variant)", variant: null },
							...mainProductVariants.map((v) => ({
								value: v.id,
								label: v.name || `${v.code || "N/A"}`,
								variant: v,
							})),
						]}
						value={selectedMainVariantId}
						onChange={(option) => {
							setSelectedMainVariantId(option?.value || null)
							setAccessoryRows([]) // Reset rows khi đổi variant
						}}
						getLabel={(option) => option.label}
						getValue={(option) => option.value}
						placeholder="Chọn variant của sản phẩm chính"
						usePortal={true}
						allowClear={true}
					/>
					{selectedMainVariant && (
						<div className="mt-2 text-xs text-blue-600">
							Đang quản lý sản phẩm đi kèm cho: <strong>{selectedMainVariant.name || selectedMainVariant.code || "N/A"}</strong>
						</div>
					)}
					{!selectedMainVariantId && (
						<div className="mt-2 text-xs text-slate-600">
							Đang quản lý sản phẩm đi kèm cho: <strong>Sản phẩm chính</strong>
						</div>
					)}
				</div>
			)}

			{/* Table */}
			<div className="overflow-x-auto">
				<div className="border border-line rounded-df">
					<table className="w-full border-collapse">
						<thead>
							<tr className="bg-slate-50 border-b border-line">
								<th className="px-3 py-2 text-center text-xs font-semibold text-slate-700 border-r border-line w-28">
									Thao tác
								</th>
								<th className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-r border-line w-12">
									STT
								</th>
								<th className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-r border-line">
									Sản phẩm đi kèm
								</th>
								<th className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-r border-line w-32">
									Giá
								</th>
								<th className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-r border-line w-32">
									Tồn kho
								</th>
								<th className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-r border-line w-32">
									Số lượng
								</th>
								<th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">
									Ghi chú
								</th>
							</tr>
						</thead>
						<tbody>
							{accessoryRows.length === 0 ? (
								<tr>
									<td colSpan={7} className="px-3 py-4 text-center text-xs text-slate-500">
										Chưa có sản phẩm đi kèm nào. Hãy thêm sản phẩm mới.
									</td>
								</tr>
							) : (
								accessoryRows.map((row, index) => {
									const selectedProduct = getSelectedProduct(row.accessoryProductId)
									
									// Get variants for selected product
									const productVariants = row.accessoryProductId
										? variantsMap[row.accessoryProductId] || []
										: []

									const selectedVariant = row.accessoryVariantId
										? productVariants.find((v) => v.id === row.accessoryVariantId)
										: null

									// Use variant price/stock if variant is selected, otherwise use product
									const displayPrice = selectedVariant
										? selectedVariant.price
										: selectedProduct?.price
									const displayStock = selectedVariant
										? selectedVariant.stock
										: selectedProduct?.quantity

									// Check if this combination (product + variant) is already used in other rows
									const isDuplicate = accessoryRows.some(
										(otherRow, otherIndex) =>
											otherIndex !== index &&
											otherRow.accessoryProductId === row.accessoryProductId &&
											otherRow.accessoryVariantId === row.accessoryVariantId,
									)

									return (
										<tr
											key={row.tempId}
											className="border-b border-line hover:bg-slate-50 transition-colors last:border-b-0"
										>
											{/* Actions column */}
											<td className="px-3 py-2 border-r border-line">
												<div className="flex items-center justify-center gap-1.5">
													<button
														onClick={() => {
															if (row.id) {
																handleDeleteExisting(row.id)
															} else {
																handleRemoveRow(row.tempId)
															}
														}}
														disabled={isSaving}
														className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
														type="button"
														title="Xóa sản phẩm đi kèm"
													>
														<LuTrash2 size={14} />
													</button>
												</div>
											</td>

											{/* Index column */}
											<td className="px-3 py-2 border-r border-line text-center text-xs text-slate-600">
												{index + 1}
											</td>

											{/* Product Selection column */}
											<td className="px-3 py-2 border-r border-line">
												<div className="space-y-1">
													<div>
														<DefaultSelectDropdown
															options={availableProducts.map((p) => ({
																value: p.id,
																label: `${p.code || "N/A"} - ${p.name}`,
																product: p,
															}))}
															value={row.accessoryProductId}
															onChange={(option) => {
																if (option) {
																	handleUpdateRow(row.tempId, {
																		accessoryProductId: option.value,
																		accessoryVariantId: null, // Reset variant when product changes
																	})
																}
															}}
															getLabel={(option) => option.label}
															getValue={(option) => option.value}
															placeholder="Chọn sản phẩm đi kèm"
															usePortal={true}
														/>
													</div>
													{selectedProduct && productVariants.length > 0 && (
														<div>
															<DefaultSelectDropdown
																options={[
																	{ value: null, label: "Sản phẩm chính (không chọn variant)", variant: null },
																	...productVariants.map((v) => ({
																		value: v.id,
																		label: v.name || `${v.code || "N/A"}`,
																		variant: v,
																	})),
																]}
																value={row.accessoryVariantId}
																onChange={(option) => {
																	handleUpdateRow(row.tempId, {
																		accessoryVariantId: option?.value || null,
																	})
																}}
																getLabel={(option) => option.label}
																getValue={(option) => option.value}
																placeholder="Chọn variant (tùy chọn)"
																usePortal={true}
																allowClear={true}
															/>
															{selectedVariant && (
																<div className="mt-1 text-xs text-blue-600">
																	Variant: {selectedVariant.name || selectedVariant.code || "N/A"}
																</div>
															)}
														</div>
													)}
													{isDuplicate && (
														<div className="mt-1 text-xs text-amber-600">
															⚠ Đã có sản phẩm/variant này trong danh sách
														</div>
													)}
												</div>
											</td>

											{/* Price column */}
											<td className="px-3 py-2 border-r border-line">
												{displayPrice !== undefined && displayPrice !== null ? (
													<div className="text-xs text-slate-700 font-medium">
														{formatViCurrency(displayPrice)}
													</div>
												) : (
													<div className="text-xs text-slate-400">-</div>
												)}
											</td>

											{/* Stock column */}
											<td className="px-3 py-2 border-r border-line">
												{displayStock !== undefined && displayStock !== null ? (
													<div className="text-xs text-slate-700 font-medium">
														{displayStock}
													</div>
												) : (
													<div className="text-xs text-slate-400">-</div>
												)}
											</td>

											{/* Quantity column */}
											<td className="px-3 py-2 border-r border-line">
												<BaseTextInput
													type="number"
													min={1}
													value={row.quantity.toString()}
													onChange={(e) =>
														handleUpdateRow(row.tempId, {
															quantity: parseInt(e) || 1,
														})
													}
													className="w-full text-sm"
												/>
											</td>

											{/* Note column */}
											<td className="px-3 py-2">
												<BaseTextInput
													value={row.note || ""}
													onChange={(e) =>
														handleUpdateRow(row.tempId, {
															note: e,
														})
													}
													placeholder="Ghi chú (tùy chọn)"
													className="w-full text-sm"
												/>
											</td>
										</tr>
									)
								})
							)}
						</tbody>
					</table>
				</div>
			</div>
		</div>
	)
}
