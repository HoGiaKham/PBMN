import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import { getProductVariants } from "@/features/products"
import type { ProductVariant } from "@/features/products/types/product-variant.types"
import { PRODUCT_VARIANTS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import type { AccessoryRow, VariantSection } from "../types"

export function useAccessoryVariants(variantSections: VariantSection[]) {
  // Get unique product IDs that need variants loaded (from all sections)
  const productIdsNeedingVariants = useMemo(() => {
    const ids = variantSections
      .flatMap((section) => section.rows)
      .map((row) => row.accessoryProductId)
      .filter((id): id is string => id !== null)
    return [...new Set(ids)]
  }, [variantSections])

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

  return variantsQueries.data || {}
}
