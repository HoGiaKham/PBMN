"use client"

import { memo, useCallback, useMemo } from "react"
import Button from "@/components/common/button/Button"
import { LuPlus, LuSave } from "react-icons/lu"
import type { Product } from "@/features/products/types/product.types"
import type { ProductVariant } from "@/features/products/types/product-variant.types"
import { AccessoryRow } from "./AccessoryRow"
import type { VariantSection as VariantSectionType } from "./types"

interface VariantSectionProps {
  section: VariantSectionType
  mainProductVariants: ProductVariant[]
  availableProducts: Product[]
  variantsMap: Record<string, ProductVariant[]>
  isSaving: boolean
  onAddRow: (variantId: string | null) => void
  onRemoveRow: (variantId: string | null, tempId: string) => void
  onUpdateRow: (
    variantId: string | null,
    tempId: string,
    updates: Partial<VariantSectionType["rows"][number]>,
  ) => void
  onSave: (variantId: string | null) => void
  onDeleteExisting: (accessoryId: string, variantId: string | null) => void
}

function VariantSectionComponent({
  section,
  mainProductVariants,
  availableProducts,
  variantsMap,
  isSaving,
  onAddRow,
  onRemoveRow,
  onUpdateRow,
  onSave,
  onDeleteExisting,
}: VariantSectionProps) {
  const variant = useMemo(() => {
    if (!section.variantId) return null
    return mainProductVariants.find((v) => v.id === section.variantId) || null
  }, [section.variantId, mainProductVariants])

  const handleUpdateRow = useCallback(
    (tempId: string, updates: Partial<VariantSectionType["rows"][number]>) => {
      onUpdateRow(section.variantId, tempId, updates)
    },
    [section.variantId, onUpdateRow],
  )

  const handleDelete = useCallback(
    (tempId: string) => {
      onRemoveRow(section.variantId, tempId)
    },
    [section.variantId, onRemoveRow],
  )

  const handleDeleteExisting = useCallback(
    (accessoryId: string) => {
      onDeleteExisting(accessoryId, section.variantId)
    },
    [section.variantId, onDeleteExisting],
  )

  return (
    <div className="space-y-3">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-2 bg-slate-100 p-3 rounded-df border border-line">
        <h6 className="text-sm font-semibold text-slate-800">
          <span className="text-red-800 font-semibold mr-2">[{variant?.code || "N/A"}]</span>
          <span className="text-blue-800">{variant?.taxName}</span>
          <span className="ml-1">- {section.variantName}</span>
        </h6>
        <div className="flex gap-2">
          <Button onClick={() => onAddRow(section.variantId)} size="sm" variant="primary">
            <LuPlus size={14} />
            Thêm sản phẩm
          </Button>
          <Button
            onClick={() => onSave(section.variantId)}
            size="sm"
            variant="primary"
            disabled={isSaving || section.isSaving || section.rows.length === 0}
          >
            <LuSave size={14} />
            {section.isSaving ? "Đang lưu..." : "Lưu tất cả"}
          </Button>
        </div>
      </div>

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
              {section.rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-4 text-center text-xs text-slate-500">
                    Chưa có sản phẩm đi kèm nào. Hãy thêm sản phẩm mới.
                  </td>
                </tr>
              ) : (
                section.rows.map((row, index) => (
                  <AccessoryRow
                    key={row.tempId}
                    row={row}
                    index={index}
                    sectionVariantId={section.variantId}
                    availableProducts={availableProducts}
                    variantsMap={variantsMap}
                    isSaving={isSaving || section.isSaving}
                    onUpdate={handleUpdateRow}
                    onDelete={handleDelete}
                    onDeleteExisting={handleDeleteExisting}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export const VariantSection = memo(VariantSectionComponent)
