import { useEffect, useMemo, useState } from "react"
import type { ProductVariant } from "@/features/products/types/product-variant.types"
import type { AccessoriesMap, VariantSection } from "../types"

export function useVariantSections(
  mainProductVariants: ProductVariant[],
  accessoriesMap: AccessoriesMap,
) {
  const [variantSections, setVariantSections] = useState<VariantSection[]>([])

  // Memoize accessoriesMap keys để tránh re-render không cần thiết
  const accessoriesMapKeys = useMemo(() => {
    return Object.keys(accessoriesMap).sort().join(",")
  }, [accessoriesMap])

  // Memoize variant IDs để tránh re-render
  const variantIdsString = useMemo(() => {
    return mainProductVariants
      .map((v) => v.id)
      .sort()
      .join(",")
  }, [mainProductVariants])

  // Initialize variant sections
  useEffect(() => {
    const sections: VariantSection[] = []

    // Add main product section (no variant)
    sections.push({
      variantId: null,
      variantName: "Sản phẩm chính",
      rows: (accessoriesMap["main"] || []).map((accessory) => ({
        id: accessory.id,
        tempId: `existing-main-${accessory.id}`,
        accessoryProductId: accessory.accessoryProductId,
        accessoryVariantId: accessory.accessoryVariantId || null,
        quantity: accessory.quantity,
        displayOrder: accessory.displayOrder,
        note: accessory.note || undefined,
        isSaving: false,
      })),
      isSaving: false,
    })

    // Add variant sections
    mainProductVariants.forEach((variant) => {
      sections.push({
        variantId: variant.id,
        variantName: variant.name || variant.code || "N/A",
        rows: (accessoriesMap[variant.id] || []).map((accessory) => ({
          id: accessory.id,
          tempId: `existing-${variant.id}-${accessory.id}`,
          accessoryProductId: accessory.accessoryProductId,
          accessoryVariantId: accessory.accessoryVariantId || null,
          quantity: accessory.quantity,
          displayOrder: accessory.displayOrder,
          note: accessory.note || undefined,
          isSaving: false,
        })),
        isSaving: false,
      })
    })

    setVariantSections(sections)
  }, [mainProductVariants, accessoriesMapKeys, variantIdsString])

  return [variantSections, setVariantSections] as const
}
