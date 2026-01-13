import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import { getProductAccessories, getProductVariants } from "@/features/products"
import type { Product } from "@/features/products/types/product.types"
import type { ProductVariant } from "@/features/products/types/product-variant.types"
import { PRODUCT_VARIANTS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import type { AccessoriesMap } from "../types"

export function useProductAccessories(product: Product) {
  // Load variants của main product
  const { data: mainProductVariants = [] } = useQuery({
    queryKey: [PRODUCT_VARIANTS_KEY, product.id],
    queryFn: () => getProductVariants(product.id),
    ...queryClientParams,
    enabled: !!product.id,
  })

  // Load accessories for all variants + main product
  const variantIds = useMemo(() => {
    return mainProductVariants.map((v) => v.id)
  }, [mainProductVariants])

  const accessoriesQueries = useQuery({
    queryKey: ["product-accessories-all", product.id, variantIds],
    queryFn: async (): Promise<AccessoriesMap> => {
      const accessoriesMap: AccessoriesMap = {}

      // Load accessories for main product (no variant)
      try {
        const mainAccessories = await getProductAccessories(product.id)
        accessoriesMap["main"] = mainAccessories
      } catch (error) {
        accessoriesMap["main"] = []
      }

      // Load accessories for each variant
      await Promise.all(
        variantIds.map(async (variantId) => {
          try {
            const variantAccessories = await getProductAccessories(product.id, variantId)
            accessoriesMap[variantId] = variantAccessories
          } catch (error) {
            accessoriesMap[variantId] = []
          }
        }),
      )

      return accessoriesMap
    },
    ...queryClientParams,
    enabled: !!product.id,
  })

  return {
    mainProductVariants,
    accessoriesMap: accessoriesQueries.data || {},
    isLoading: accessoriesQueries.isLoading,
    refetch: accessoriesQueries.refetch,
  }
}
