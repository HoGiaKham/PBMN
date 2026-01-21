"use client"

import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import Checkbox from "@/components/common/form/Checkbox"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"
import {
  createProductVariants,
  deleteProductVariant,
  getProductVariants,
  updateProductVariant,
} from "@/features/products/services/product-variant-service"
import type {
  CreateProductVariantsDto,
  ProductAttribute,
  ProductAttributeValue,
  ProductVariant,
} from "@/features/products/types/product-variant.types"
import type { Product } from "@/features/products/types/product.types"
import { PRODUCT_VARIANTS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useState } from "react"
import { LuPlus, LuSave, LuTrash2 } from "react-icons/lu"

interface ProductVariantFormProps {
  product: Product
  attributes: ProductAttribute[]
}

interface VariantRow {
  id?: string // variantId nếu là variant hiện có
  tempId: string // ID tạm cho row mới
  name: string | null
  code?: string | null
  taxName?: string
  taxPercent?: number | null
  unit?: string | null
  weight?: number | null
  attributeSelections: Record<string, string | null> // attributeId -> attributeValueId
  price: number | null
  stock: number | null
  isActive: boolean
  isSaving: boolean
  isDeleting?: boolean
}

export default function ProductVariantForm({ product, attributes }: ProductVariantFormProps) {
  const queryClient = useQueryClient()
  const [variantRows, setVariantRows] = useState<VariantRow[]>([])
  const [isSavingAll, setIsSavingAll] = useState(false)

  // Fetch existing variants
  const {
    data: existingVariants = [],
    isLoading: isLoadingVariants,
    refetch: refetchVariants,
  } = useQuery({
    queryKey: [PRODUCT_VARIANTS_KEY, product.id],
    queryFn: () => getProductVariants(product.id),
    ...queryClientParams,
    enabled: !!product.id,
  })

  // Load existing variants into rows
  useEffect(() => {
    if (existingVariants.length > 0 && variantRows.length === 0) {
      const loadedRows: VariantRow[] = existingVariants.map((variant) => {
        const attributeSelections: Record<string, string | null> = {}

        // Map attributeValueIds to attributeSelections
        if (variant.attributeValueIds && variant.options) {
          attributes.forEach((attr) => {
            const option = variant.options?.find((opt) => opt.attributeId === attr.id)
            if (option) {
              attributeSelections[attr.id] = option.attributeValueId
            }
          })
        }

        return {
          id: variant.id,
          tempId: `existing-${variant.id}`,
          name: variant.name,
          code: variant.code,
          taxName: variant.taxName,
          taxPercent: variant.taxPercent,
          unit: variant.unit,
          weight: variant.weight,
          attributeSelections,
          price: variant.price,
          stock: variant.stock,
          isActive: variant.isActive,
          isSaving: false,
        }
      })
      setVariantRows(loadedRows)
    }
  }, [existingVariants, attributes])

  // Build variant name from attribute selections
  const buildVariantName = useCallback(
    (attributeSelections: Record<string, string | null>): string | null => {
      const valueParts: string[] = []

      attributes.forEach((attr) => {
        const valueId = attributeSelections[attr.id]
        if (valueId) {
          const value = attr.values?.find((v) => v.id === valueId)
          if (value) {
            valueParts.push(value.value)
          }
        }
      })

      if (valueParts.length === 0) return null

      return `${product.name} (${valueParts.join(" - ")})`
    },
    [attributes, product.name],
  )

  // Update variant name when attribute selections change
  const updateVariantName = useCallback(
    (rowIndex: number) => {
      setVariantRows((prev) => {
        const next = [...prev]
        const row = next[rowIndex]
        if (row) {
          const newName = buildVariantName(row.attributeSelections)
          // Only update if name is empty or matches the auto-generated pattern
          if (!row.name || row.name.startsWith(product.name + " (")) {
            row.name = newName
          }
        }
        return next
      })
    },
    [buildVariantName, product.name],
  )

  // Build variants mutation (for creating new variants from combinations)
  const buildVariantsMutation = useMutation({
    mutationFn: (dto: Omit<CreateProductVariantsDto, "productId">) =>
      createProductVariants(product.id, dto),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Tạo biến thể thành công",
        content: "Các biến thể đã được tạo thành công",
      })
      queryClient.invalidateQueries({ queryKey: [PRODUCT_VARIANTS_KEY, product.id] })
      refetchVariants()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Tạo biến thể thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  // Generate combinations from selected attribute values
  const generateCombinations = useCallback(() => {
    if (attributes.length === 0) {
      showToast({
        status: "failed",
        title: "Chưa có thuộc tính",
        content: "Vui lòng tạo thuộc tính trước",
      })
      return
    }

    // Get all attribute values
    const attributeValueLists: ProductAttributeValue[][] = attributes.map(
      (attr) => attr.values || [],
    )

    // Check if all attributes have values
    if (attributeValueLists.some((values) => values.length === 0)) {
      showToast({
        status: "failed",
        title: "Thuộc tính chưa đầy đủ",
        content: "Mỗi thuộc tính cần có ít nhất một giá trị",
      })
      return
    }

    // Generate all combinations
    const combinations: string[][] = attributeValueLists.reduce<string[][]>(
      (acc, current) => {
        const combos: string[][] = []
        acc.forEach((prev) => {
          current.forEach((value) => {
            combos.push([...prev, value.id])
          })
        })
        return combos
      },
      [[]],
    )

    // Create variant rows from combinations
    const rows: VariantRow[] = combinations.map((valueIds) => {
      const attributeSelections: Record<string, string | null> = {}
      attributes.forEach((attr, attrIndex) => {
        attributeSelections[attr.id] = valueIds[attrIndex] || null
      })

      const name = buildVariantName(attributeSelections)

      return {
        tempId: `new-${Date.now()}-${Math.random()}`,
        name,
        taxName: product.taxName,
        taxPercent: undefined,
        unit: product.unit,
        weight: product.weight,
        attributeSelections,
        price: product.price ?? null,
        stock: product.quantity ?? 0,
        isActive: product.isActive ?? true,
        isSaving: false,
      }
    })

    setVariantRows((prev) => [...prev, ...rows])
  }, [attributes, product.price, product.quantity, product.isActive, buildVariantName])

  const handleAddRow = useCallback(() => {
    const attributeSelections: Record<string, string | null> = {}
    attributes.forEach((attr) => {
      attributeSelections[attr.id] = null
    })

    setVariantRows((prev) => [
      ...prev,
      {
        tempId: `new-${Date.now()}`,
        name: null,
        taxName: product.taxName,
        unit: product.unit,
        weight: product.weight,
        attributeSelections,
        price: product.price ?? null,
        stock: product.quantity ?? 0,
        isActive: product.isActive ?? true,
        isSaving: false,
      },
    ])
  }, [attributes, product.price, product.quantity, product.isActive])

  const handleRemoveRow = useCallback(
    async (tempId: string) => {
      const rowIndex = variantRows.findIndex((row) => row.tempId === tempId)
      if (rowIndex === -1) return

      const row = variantRows[rowIndex]

      // Nếu chưa có id (row mới), chỉ xóa khỏi state
      if (!row.id) {
        setVariantRows((prev) => prev.filter((r) => r.tempId !== tempId))
        return
      }

      // Confirm xóa
      if (!confirm(`Bạn có chắc chắn muốn xóa biến thể "${row.name || "này"}"?`)) {
        return
      }

      // Set isDeleting
      setVariantRows((prev) => {
        const next = [...prev]
        next[rowIndex].isDeleting = true
        return next
      })

      try {
        await deleteProductVariant(product.id, row.id)
        showToast({
          status: "success",
          title: "Xóa thành công",
        })
        await refetchVariants()
      } catch (error: any) {
        showToast({
          status: "failed",
          title: "Xóa thất bại",
          content: error?.message || "Vui lòng thử lại",
        })
        setVariantRows((prev) => {
          const next = [...prev]
          const idx = next.findIndex((r) => r.tempId === tempId)
          if (idx !== -1) {
            next[idx].isDeleting = false
          }
          return next
        })
      }
    },
    [variantRows, product.id, refetchVariants],
  )

  const handleAttributeChange = useCallback(
    (tempId: string, attributeId: string, valueId: string | null) => {
      setVariantRows((prev) => {
        const next = prev.map((row) => {
          if (row.tempId === tempId) {
            const newSelections = {
              ...row.attributeSelections,
              [attributeId]: valueId,
            }
            const newName = buildVariantName(newSelections)
            return {
              ...row,
              attributeSelections: newSelections,
              // Auto-update name if it matches the pattern
              name: !row.name || row.name.startsWith(product.name + " (") ? newName : row.name,
            }
          }
          return row
        })
        return next
      })
    },
    [buildVariantName, product.name],
  )

  const handleNameChange = useCallback((tempId: string, name: string | null) => {
    setVariantRows((prev) => prev.map((row) => (row.tempId === tempId ? { ...row, name } : row)))
  }, [])

  const handleCodeChange = useCallback((tempId: string, code: string | null) => {
    setVariantRows((prev) => prev.map((row) => (row.tempId === tempId ? { ...row, code } : row)))
  }, [])

  const handlePriceChange = useCallback((tempId: string, price: number | null) => {
    setVariantRows((prev) => prev.map((row) => (row.tempId === tempId ? { ...row, price } : row)))
  }, [])

  const handleTaxPercentChange = useCallback((tempId: string, taxPercent: number | null) => {
    setVariantRows((prev) =>
      prev.map((row) => (row.tempId === tempId ? { ...row, taxPercent } : row)),
    )
  }, [])

  const handleStockChange = useCallback((tempId: string, stock: number | null) => {
    setVariantRows((prev) => prev.map((row) => (row.tempId === tempId ? { ...row, stock } : row)))
  }, [])

  const handleIsActiveChange = useCallback((tempId: string, isActive: boolean) => {
    setVariantRows((prev) =>
      prev.map((row) => (row.tempId === tempId ? { ...row, isActive } : row)),
    )
  }, [])

  const handleTaxNameChange = useCallback((tempId: string, taxName: string) => {
    setVariantRows((prev) =>
      prev.map((row) => (row.tempId === tempId ? { ...row, taxName: taxName || undefined } : row)),
    )
  }, [])

  const handleUnitChange = useCallback((tempId: string, unit: string) => {
    setVariantRows((prev) =>
      prev.map((row) => (row.tempId === tempId ? { ...row, unit: unit || undefined } : row)),
    )
  }, [])

  const handleWeightChange = useCallback((tempId: string, weight: number | null) => {
    setVariantRows((prev) => prev.map((row) => (row.tempId === tempId ? { ...row, weight } : row)))
  }, [])

  // Save single row
  const handleSaveRow = useCallback(
    async (rowIndex: number) => {
      const row = variantRows[rowIndex]
      if (!row) return

      // Validate
      for (const attr of attributes) {
        if (!row.attributeSelections[attr.id]) {
          showToast({
            status: "failed",
            title: "Thông tin chưa đầy đủ",
            content: "Vui lòng chọn đầy đủ giá trị cho tất cả thuộc tính",
          })
          return
        }
      }

      if (!row.price || row.price <= 0) {
        showToast({
          status: "failed",
          title: "Giá không hợp lệ",
          content: "Vui lòng nhập giá lớn hơn 0",
        })
        return
      }

      setVariantRows((prev) => {
        const next = [...prev]
        next[rowIndex].isSaving = true
        return next
      })

      try {
        if (row.id) {
          // Update existing variant
          // Parse price và stock thành number
          const parsedPrice = typeof row.price === "string" ? parseFloat(row.price) : row.price
          const parsedStock =
            row.stock !== undefined && row.stock !== null
              ? typeof row.stock === "string"
                ? parseInt(row.stock, 10)
                : row.stock
              : (row.stock ?? 0)

          await updateProductVariant(product.id, row.id, {
            code: row.code,
            name: row.name,
            price: parsedPrice!,
            taxName: row.taxName,
            taxPercent: row.taxPercent,
            unit: row.unit,
            weight: row.weight,
            stock: parsedStock,
            isActive: row.isActive,
          })
          showToast({
            status: "success",
            title: "Cập nhật biến thể thành công",
          })
        } else {
          // Create new variant
          // Collect all unique values for this row
          const attributesForApi = attributes.map((attr, index) => {
            const valueId = row.attributeSelections[attr.id]
            const value = attr.values?.find((v) => v.id === valueId)
            return {
              code: attr.code,
              name: attr.name,
              sortOrder: attr.sortOrder ?? index,
              values: value ? [{ value: value.value, sortOrder: value.sortOrder ?? 0 }] : [],
            }
          })

          // Parse price và stock thành number
          const parsedPrice = typeof row.price === "string" ? parseFloat(row.price) : row.price
          const parsedStock =
            row.stock !== undefined && row.stock !== null
              ? typeof row.stock === "string"
                ? parseInt(row.stock, 10)
                : row.stock
              : (row.stock ?? 0)

          const createdVariants = await createProductVariants(product.id, {
            attributes: attributesForApi,
            price: parsedPrice!,
            code: row.code,
            name: row.name,
            taxName: row.taxName,
            taxPercent: row.taxPercent,
            unit: row.unit,
            weight: row.weight,
            stock: parsedStock,
            isActive: row.isActive,
          })

          // Tìm variant mới tạo tương ứng với row và set id
          if (createdVariants && createdVariants.length > 0) {
            // Lấy valueIds từ attributeSelections của row
            const rowValueIds = Object.values(row.attributeSelections)
              .filter((id): id is string => !!id)
              .sort()

            // Tìm variant có attributeValueIds khớp
            const matchedVariant = createdVariants.find((variant) => {
              if (
                !variant.attributeValueIds ||
                variant.attributeValueIds.length !== rowValueIds.length
              ) {
                return false
              }
              const variantValueIds = [...variant.attributeValueIds].sort()
              return variantValueIds.every((id, index) => id === rowValueIds[index])
            })

            if (matchedVariant) {
              // Cập nhật row với id mới
              setVariantRows((prev) => {
                const next = [...prev]
                const rowToUpdate = next[rowIndex]
                if (rowToUpdate && rowToUpdate.tempId === row.tempId) {
                  next[rowIndex] = {
                    ...rowToUpdate,
                    id: matchedVariant.id,
                    tempId: `existing-${matchedVariant.id}`,
                  }
                }
                return next
              })
            }
          }

          showToast({
            status: "success",
            title: "Tạo biến thể thành công",
          })
        }

        await refetchVariants()
      } catch (error: any) {
        showToast({
          status: "failed",
          title: row.id ? "Cập nhật thất bại" : "Tạo thất bại",
          content: error?.message || "Vui lòng thử lại",
        })
      } finally {
        setVariantRows((prev) => {
          const next = [...prev]
          next[rowIndex].isSaving = false
          return next
        })
      }
    },
    [variantRows, attributes, product.id, refetchVariants],
  )

  // Save all rows
  const handleSaveAll = useCallback(async () => {
    if (variantRows.length === 0) {
      showToast({
        status: "failed",
        title: "Chưa có biến thể",
        content: "Vui lòng tạo ít nhất một biến thể",
      })
      return
    }

    // Validate all rows
    for (let i = 0; i < variantRows.length; i++) {
      const row = variantRows[i]
      for (const attr of attributes) {
        if (!row.attributeSelections[attr.id]) {
          showToast({
            status: "failed",
            title: "Thông tin chưa đầy đủ",
            content: `Dòng ${i + 1}: Vui lòng chọn đầy đủ giá trị cho tất cả thuộc tính`,
          })
          return
        }
      }

      if (!row.price || row.price <= 0) {
        showToast({
          status: "failed",
          title: "Giá không hợp lệ",
          content: `Dòng ${i + 1}: Vui lòng nhập giá lớn hơn 0`,
        })
        return
      }
    }

    setIsSavingAll(true)
    let successCount = 0
    let failCount = 0

    try {
      // Save each row sequentially
      for (let i = 0; i < variantRows.length; i++) {
        const row = variantRows[i]

        try {
          if (row.id) {
            // Update existing variant
            // Parse price và stock thành number
            const parsedPrice = typeof row.price === "string" ? parseFloat(row.price) : row.price
            const parsedStock =
              row.stock !== undefined && row.stock !== null
                ? typeof row.stock === "string"
                  ? parseInt(row.stock, 10)
                  : row.stock
                : (row.stock ?? 0)

            await updateProductVariant(product.id, row.id, {
              name: row.name,
              price: parsedPrice!,
              taxName: row.taxName,
              unit: row.unit,
              weight: row.weight,
              stock: parsedStock,
              isActive: row.isActive,
            })
            successCount++
          } else {
            // Create new variant
            const attributesForApi = attributes.map((attr, index) => {
              const valueId = row.attributeSelections[attr.id]
              const value = attr.values?.find((v) => v.id === valueId)
              return {
                code: attr.code,
                name: attr.name,
                sortOrder: attr.sortOrder ?? index,
                values: value ? [{ value: value.value, sortOrder: value.sortOrder ?? 0 }] : [],
              }
            })

            // Parse price và stock thành number
            const parsedPrice = typeof row.price === "string" ? parseFloat(row.price) : row.price
            const parsedStock =
              row.stock !== undefined && row.stock !== null
                ? typeof row.stock === "string"
                  ? parseInt(row.stock, 10)
                  : row.stock
                : (row.stock ?? 0)

            const createdVariants = await createProductVariants(product.id, {
              attributes: attributesForApi,
              price: parsedPrice!,
              name: row.name,
              code: row.code,
              taxName: row.taxName,
              taxPercent: row.taxPercent,
              unit: row.unit,
              weight: row.weight,
              stock: parsedStock,
              isActive: row.isActive,
            })

            // Tìm variant mới tạo tương ứng với row và set id
            if (createdVariants && createdVariants.length > 0) {
              // Lấy valueIds từ attributeSelections của row
              const rowValueIds = Object.values(row.attributeSelections)
                .filter((id): id is string => !!id)
                .sort()

              // Tìm variant có attributeValueIds khớp
              const matchedVariant = createdVariants.find((variant) => {
                if (
                  !variant.attributeValueIds ||
                  variant.attributeValueIds.length !== rowValueIds.length
                ) {
                  return false
                }
                const variantValueIds = [...variant.attributeValueIds].sort()
                return variantValueIds.every((id, index) => id === rowValueIds[index])
              })

              if (matchedVariant) {
                // Cập nhật row với id mới
                setVariantRows((prev) => {
                  const next = [...prev]
                  const rowToUpdate = next[i]
                  if (rowToUpdate && !rowToUpdate.id && rowToUpdate.tempId === row.tempId) {
                    next[i] = {
                      ...rowToUpdate,
                      id: matchedVariant.id,
                      tempId: `existing-${matchedVariant.id}`,
                    }
                  }
                  return next
                })
              }
            }

            successCount++
          }
        } catch (error: any) {
          failCount++
          console.error(`Failed to save row ${i + 1}:`, error)
        }
      }

      await refetchVariants()

      if (failCount === 0) {
        showToast({
          status: "success",
          title: "Lưu tất cả thành công",
          content: `Đã lưu ${successCount} biến thể`,
        })
      } else {
        showToast({
          status: "failed",
          title: "Lưu không hoàn toàn",
          content: `Thành công: ${successCount}, Thất bại: ${failCount}`,
        })
      }
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Lưu thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    } finally {
      setIsSavingAll(false)
    }
  }, [variantRows, attributes, product.id, refetchVariants])

  // Get attribute value by ID
  const getAttributeValue = useCallback(
    (attributeId: string, valueId: string | null): ProductAttributeValue | null => {
      const attr = attributes.find((a) => a.id === attributeId)
      if (!attr || !valueId) return null
      return attr.values?.find((v) => v.id === valueId) || null
    },
    [attributes],
  )

  if (isLoadingVariants) {
    return <div className="text-center py-8 text-slate-500">Đang tải...</div>
  }

  if (attributes.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        Chưa có thuộc tính. Vui lòng tạo thuộc tính trước khi tạo biến thể.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded p-3 border border-line space-y-3">
        <div className="flex gap-2 items-center justify-between">
          <h6 className="text-sm font-semibold text-slate-700">Biến thể sản phẩm</h6>

          <div className="flex gap-2">
            <Button variant="outline" onClick={generateCombinations} size="sm">
              <LuPlus size={16} />
              Tạo tất cả tổ hợp
            </Button>
            <Button variant="outline" onClick={handleAddRow} size="sm">
              <LuPlus size={16} />
              Thêm dòng thủ công
            </Button>
            <Button
              onClick={handleSaveAll}
              disabled={isSavingAll || variantRows.some((r) => r.isSaving)}
              size="sm"
            >
              <LuSave size={16} />
              {isSavingAll ? "Đang lưu tất cả..." : "Lưu tất cả"}
            </Button>
          </div>
        </div>

        {/* Variants Table */}
        {variantRows.length > 0 && (
          <div className="bg-white rounded border border-line overflow-hidden">
            <div className="overflow-auto custom-scrollbar w-full h-[600px]">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-line">
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-12">
                      STT
                    </th>
                    <th className="px-2.5 py-2.5 text-center text-xs font-semibold text-slate-700 border-r border-line min-w-24">
                      Thao tác
                    </th>
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[300px]">
                      Tên sản phẩm (tùy chọn)
                    </th>
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[120px]">
                      Mã sản phẩm
                    </th>
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[120px]">
                      Giá (VND)
                    </th>
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[300px]">
                      Tên theo thuế
                    </th>
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[120px]">
                      Thuế
                    </th>
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[120px]">
                      Đơn vị
                    </th>
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[120px]">
                      Khối lượng (g)
                    </th>
                    <th className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[120px]">
                      Tồn kho
                    </th>
                    <th className="px-2.5 py-2.5 text-center text-xs font-semibold text-slate-700 border-r border-line min-w-[120px]">
                      Hoạt động
                    </th>
                    {attributes.map((attr) => (
                      <th
                        key={attr.id}
                        className="px-2.5 py-2.5 text-left text-xs font-semibold text-slate-700 border-r border-line min-w-[200px]"
                      >
                        {attr.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {variantRows.map((row, index) => (
                    <tr
                      key={row.tempId}
                      className="border-b border-line hover:bg-slate-50 transition-colors last:border-b-0"
                    >
                      {/* STT */}
                      <td className="px-1.5 py-2 border-r border-line text-center text-xs text-slate-600">
                        {index + 1}
                      </td>

                      {/* Actions */}
                      <td className="px-1.5 py-2 border-r border-line">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleSaveRow(index)}
                            disabled={row.isSaving || isSavingAll}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            type="button"
                            title="Lưu"
                          >
                            <LuSave size={14} />
                          </button>
                          <button
                            onClick={() => handleRemoveRow(row.tempId)}
                            disabled={row.isSaving || row.isDeleting || isSavingAll}
                            className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            type="button"
                            title={row.isDeleting ? "Đang xóa..." : "Xóa dòng"}
                          >
                            <LuTrash2 size={14} />
                          </button>
                        </div>
                      </td>

                      {/* Name */}
                      <td className="px-1.5 py-2 border-r border-line">
                        <BaseTextInput
                          value={row.name || ""}
                          onChange={(v: string) => handleNameChange(row.tempId, v || null)}
                          placeholder="Tên biến thể..."
                          className="w-full text-sm"
                        />
                      </td>

                      <td className="px-1.5 py-2 border-r border-line">
                        <BaseTextInput
                          value={row.code || ""}
                          onChange={(v: string) => handleCodeChange(row.tempId, v || null)}
                          placeholder="Mã sản phẩm"
                          className="w-full text-sm"
                        />
                      </td>

                      <td className="px-1.5 py-2 border-r border-line">
                        <input
                          type="number"
                          value={row.price ?? ""}
                          onChange={(e) =>
                            handlePriceChange(
                              row.tempId,
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                          placeholder="0"
                          className="w-full px-1.5 py-2 text-sm border border-line rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          min="0"
                          step="0.01"
                        />
                      </td>

                      {/* Tax Name */}
                      <td className="px-1.5 py-2 border-r border-line">
                        <BaseTextInput
                          value={row.taxName || ""}
                          onChange={(v: string) => handleTaxNameChange(row.tempId, v)}
                          placeholder="Tên theo thuế..."
                          className="w-full text-sm"
                        />
                      </td>

                      <td className="px-1.5 py-2 border-r border-line">
                        <input
                          type="number"
                          value={row.taxPercent ?? ""}
                          onChange={(e) =>
                            handleTaxPercentChange(
                              row.tempId,
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                          placeholder="0"
                          className="w-full px-1.5 py-2 text-sm border border-line rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          min="0"
                          step="0.01"
                        />
                      </td>

                      {/* Unit */}
                      <td className="px-1.5 py-2 border-r border-line">
                        <BaseTextInput
                          value={row.unit || ""}
                          onChange={(v: string) => handleUnitChange(row.tempId, v)}
                          placeholder="Đơn vị..."
                          className="w-full text-sm"
                        />
                      </td>

                      {/* Weight */}
                      <td className="px-1.5 py-2 border-r border-line">
                        <input
                          type="number"
                          value={row.weight ?? ""}
                          onChange={(e) =>
                            handleWeightChange(
                              row.tempId,
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                          placeholder="0"
                          className="w-full px-1.5 py-2 text-sm border border-line rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          min="0"
                          step="0.01"
                        />
                      </td>

                      {/* Stock */}
                      <td className="px-1.5 py-2 border-r border-line">
                        <input
                          type="number"
                          value={row.stock ?? ""}
                          onChange={(e) =>
                            handleStockChange(
                              row.tempId,
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                          placeholder="0"
                          className="w-full px-1.5 py-2 text-sm border border-line rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                          min="0"
                          step="1"
                        />
                      </td>

                      {/* IsActive */}
                      <td className="px-1.5 py-2 border-r border-line">
                        <div className="flex items-center justify-center">
                          <Checkbox
                            checked={row.isActive}
                            onChange={(value: boolean) => handleIsActiveChange(row.tempId, value)}
                            enabled={!row.isSaving && !isSavingAll}
                          />
                        </div>
                      </td>

                      {/* Attribute columns */}
                      {attributes.map((attr) => {
                        const selectedValueId = row.attributeSelections[attr.id]

                        return (
                          <td key={attr.id} className="px-1.5 py-2 border-r border-line">
                            <DefaultSelectDropdown
                              options={attr.values || []}
                              value={selectedValueId}
                              onChange={(value) => {
                                const valueId = value ? (value as ProductAttributeValue).id : null
                                handleAttributeChange(row.tempId, attr.id, valueId)
                              }}
                              getLabel={(val) => (val as ProductAttributeValue).value}
                              getValue={(val) => (val as ProductAttributeValue).id}
                              placeholder="Chọn..."
                              allowClear={false}
                              className="w-full"
                              buttonClassName="text-sm"
                            />
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Show existing variants count if no rows */}
        {existingVariants.length === 0 && variantRows.length === 0 && (
          <div className="bg-white rounded border border-line p-4">
            <h4 className="font-semibold text-slate-900 mb-3">
              Biến thể hiện có ({existingVariants.length})
            </h4>
            <p className="text-sm text-slate-600">
              Sử dụng nút "Tạo tất cả tổ hợp" hoặc "Thêm dòng thủ công" để tạo biến thể mới.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
