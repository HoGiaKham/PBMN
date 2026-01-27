import { useQuery } from "@tanstack/react-query"
import { getAllProducts } from "../services/product-service"
import type { GetAllProductsParams } from "../services/product-service"
import { queryClientParams } from "@/lib/server"

export function useProductsQuery(params?: GetAllProductsParams) {
  return useQuery({
    queryKey: ["products", params],
    queryFn: () => getAllProducts(params),
    ...queryClientParams,
    staleTime: 5000,
  })
}