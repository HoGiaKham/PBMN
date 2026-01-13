"use client"

import { memo, useMemo } from "react"
import { BaseTextInput } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { Product } from "@/features/products/types/product.types"
import type { ProductVariant } from "@/features/products/types/product-variant.types"
import { formatViCurrency } from "@/lib/server"
import type { AccessoryRow as AccessoryRowType } from "./types"

interface AccessoryRowProps {
  row: AccessoryRowType
  index: number
  sectionVariantId: string | null
  availableProducts: Product[]
  variantsMap: Record<string, ProductVariant[]>
  isSaving: boolean
  onUpdate: (tempId: string, updates: Partial<AccessoryRowType>) => void
  onDelete: (tempId: string) => void
  onDeleteExisting: (accessoryId: string) => void
}

function AccessoryRowComponent({
  row,
  index,
  sectionVariantId,
  availableProducts,
  variantsMap,
  isSaving,
  onUpdate,
  onDelete,
  onDeleteExisting,
}: AccessoryRowProps) {
  const selectedProduct = useMemo(() => {
    if (!row.accessoryProductId) return null
    return availableProducts.find((p) => p.id === row.accessoryProductId) || null
  }, [row.accessoryProductId, availableProducts])

  const productVariants = useMemo(() => {
    if (!row.accessoryProductId) return []
    return variantsMap[row.accessoryProductId] || []
  }, [row.accessoryProductId, variantsMap])

  const selectedVariant = useMemo(() => {
    if (!row.accessoryVariantId) return null
    return productVariants.find((v) => v.id === row.accessoryVariantId) || null
  }, [row.accessoryVariantId, productVariants])

  const displayPrice = useMemo(() => {
    return selectedVariant?.price ?? selectedProduct?.price
  }, [selectedVariant, selectedProduct])

  const displayStock = useMemo(() => {
    return selectedVariant?.stock ?? selectedProduct?.quantity
  }, [selectedVariant, selectedProduct])

  return (
    <tr className="border-b border-line hover:bg-slate-50 transition-colors last:border-b-0">
      {/* Actions column */}
      <td className="px-3 py-2 border-r border-line">
        <div className="flex items-center justify-center gap-1.5">
          <button
            onClick={() => {
              if (row.id) {
                onDeleteExisting(row.id)
              } else {
                onDelete(row.tempId)
              }
            }}
            disabled={isSaving}
            className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            type="button"
            title="Xóa sản phẩm đi kèm"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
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
                  onUpdate(row.tempId, {
                    accessoryProductId: option.value,
                    accessoryVariantId: null,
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
                  onUpdate(row.tempId, {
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
        </div>
      </td>

      {/* Price column */}
      <td className="px-3 py-2 border-r border-line">
        {displayPrice !== undefined && displayPrice !== null ? (
          <div className="text-xs text-slate-700 font-medium">{formatViCurrency(displayPrice)}</div>
        ) : (
          <div className="text-xs text-slate-400">-</div>
        )}
      </td>

      {/* Stock column */}
      <td className="px-3 py-2 border-r border-line">
        {displayStock !== undefined && displayStock !== null ? (
          <div className="text-xs text-slate-700 font-medium">{displayStock}</div>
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
            onUpdate(row.tempId, {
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
            onUpdate(row.tempId, {
              note: e,
            })
          }
          placeholder="Ghi chú (tùy chọn)"
          className="w-full text-sm"
        />
      </td>
    </tr>
  )
}

export const AccessoryRow = memo(AccessoryRowComponent)
