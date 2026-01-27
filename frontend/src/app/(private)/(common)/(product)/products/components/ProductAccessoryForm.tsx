"use client"

import { useCallback, useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { showToast } from "@/components/common/ToastMessage"
import { bulkUpsertProductAccessories, deleteProductAccessory } from "@/features/products"
import type { Product } from "@/features/products/types/product.types"
import type { ProductAccessoryItemDto } from "@/features/products/types/product-accessory.types"
import { PRODUCTS_KEY } from "@/lib/constants"
import { getAllProducts } from "@/features/products"
import { queryClientParams } from "@/lib/server"
import { VariantSection } from "./product-accessory/VariantSection"
import { useProductAccessories } from "./product-accessory/hooks/useProductAccessories"
import { useAccessoryVariants } from "./product-accessory/hooks/useAccessoryVariants"
import { useVariantSections } from "./product-accessory/hooks/useVariantSections"
import type { AccessoryRow, VariantSection as VariantSectionType } from "./product-accessory/types"

interface ProductAccessoryFormProps {
  product: Product
}

export default function ProductAccessoryForm({ product }: ProductAccessoryFormProps) {
  const queryClient = useQueryClient()
  const [isSaving, setIsSaving] = useState(false)

  // Load product accessories and variants
  const {
    mainProductVariants,
    accessoriesMap,
    isLoading,
    refetch: refetchAccessories,
  } = useProductAccessories(product)

  // Fetch all products for selection
  const { data: allProductsData } = useQuery({
    queryKey: [PRODUCTS_KEY, { page: 1, limit: 1000 }],
    queryFn: () => getAllProducts({ page: 1, limit: 1000 }),
    ...queryClientParams,
  })

  const availableProducts = useMemo(() => {
    if (!allProductsData?.data) return []
    return allProductsData.data.filter((p) => p.id !== product.id)
  }, [allProductsData, product.id])

  // Initialize variant sections
  const [variantSections, setVariantSections] = useVariantSections(
    mainProductVariants,
    accessoriesMap,
  )

  // Load variants for accessory products
  const variantsMap = useAccessoryVariants(variantSections)

  const handleAddRow = useCallback(
    (variantId: string | null) => {
      setVariantSections((prev) =>
        prev.map((section) => {
          if (section.variantId === variantId) {
            const newRow: AccessoryRow = {
              tempId: `new-${variantId || "main"}-${Date.now()}`,
              accessoryProductId: null,
              accessoryVariantId: null,
              quantity: 1,
              displayOrder: section.rows.length,
              note: "",
              isSaving: false,
            }
            return {
              ...section,
              rows: [...section.rows, newRow],
            }
          }
          return section
        }),
      )
    },
    [setVariantSections],
  )

  const handleRemoveRow = useCallback(
    (variantId: string | null, tempId: string) => {
      setVariantSections((prev) =>
        prev.map((section) => {
          if (section.variantId === variantId) {
            return {
              ...section,
              rows: section.rows.filter((row) => row.tempId !== tempId),
            }
          }
          return section
        }),
      )
    },
    [setVariantSections],
  )

  const handleUpdateRow = useCallback(
    (variantId: string | null, tempId: string, updates: Partial<AccessoryRow>) => {
      setVariantSections((prev) =>
        prev.map((section) => {
          if (section.variantId === variantId) {
            return {
              ...section,
              rows: section.rows.map((row) =>
                row.tempId === tempId ? { ...row, ...updates } : row,
              ),
            }
          }
          return section
        }),
      )
    },
    [setVariantSections],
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
        queryKey: ["product-accessories-all", product.id],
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
    mutationFn: (accessoryId: string) => deleteProductAccessory(product.id, accessoryId),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Xóa sản phẩm đi kèm thành công",
      })
      queryClient.invalidateQueries({
        queryKey: ["product-accessories-all", product.id],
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

  const handleSave = useCallback(
    async (variantId: string | null) => {
      const section = variantSections.find((s) => s.variantId === variantId)
      if (!section) return

      // Validate all rows
      const invalidRows = section.rows.filter((row) => !row.accessoryProductId)
      if (invalidRows.length > 0) {
        showToast({
          status: "failed",
          title: "Vui lòng chọn sản phẩm đi kèm cho tất cả các dòng",
        })
        return
      }

      // Check for duplicate combinations
      const combinations = new Set<string>()
      for (const row of section.rows) {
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
      setVariantSections((prev) =>
        prev.map((s) => (s.variantId === variantId ? { ...s, isSaving: true } : s)),
      )

      try {
        const accessories: ProductAccessoryItemDto[] = section.rows.map((row) => ({
          accessoryProductId: row.accessoryProductId!,
          accessoryVariantId: row.accessoryVariantId || undefined,
          quantity: row.quantity,
          displayOrder: row.displayOrder,
          note: row.note || undefined,
        }))

        await bulkUpsertMutation.mutateAsync({
          mainVariantId: variantId || undefined,
          accessories,
        })

        // Reset rows after successful save
        setVariantSections((prev) =>
          prev.map((s) => (s.variantId === variantId ? { ...s, rows: [], isSaving: false } : s)),
        )
      } catch (error) {
        // Error handled by mutation
        setVariantSections((prev) =>
          prev.map((s) => (s.variantId === variantId ? { ...s, isSaving: false } : s)),
        )
      } finally {
        setIsSaving(false)
      }
    },
    [variantSections, bulkUpsertMutation, setVariantSections],
  )

  const handleDeleteExisting = useCallback(
    async (accessoryId: string, variantId: string | null) => {
      if (!confirm("Bạn có chắc chắn muốn xóa sản phẩm đi kèm này?")) {
        return
      }
      await deleteMutation.mutateAsync(accessoryId)
      // Remove from rows
      setVariantSections((prev) =>
        prev.map((section) => {
          if (section.variantId === variantId) {
            return {
              ...section,
              rows: section.rows.filter((row) => row.id !== accessoryId),
            }
          }
          return section
        }),
      )
    },
    [deleteMutation, setVariantSections],
  )

  if (isLoading) {
    return <div className="text-center py-8">Đang tải danh sách sản phẩm đi kèm...</div>
  }

  return (
    <div className="bg-white rounded-df border border-line p-3 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h6 className="text-sm font-semibold text-slate-700">Sản phẩm đi kèm</h6>
      </div>

      {/* Render all variant sections */}
      {variantSections.map((section) => (
        <VariantSection
          key={section.variantId || "main"}
          section={section}
          mainProductVariants={mainProductVariants}
          availableProducts={availableProducts}
          variantsMap={variantsMap}
          isSaving={isSaving}
          onAddRow={handleAddRow}
          onRemoveRow={handleRemoveRow}
          onUpdateRow={handleUpdateRow}
          onSave={handleSave}
          onDeleteExisting={handleDeleteExisting}
        />
      ))}
    </div>
  )
}
