import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import type { ProviderConfigGateway } from "../types/integration-config.types"
import { fetchProviderConfig } from "../services/integration-config.service"
import { queryClientParams } from "@/lib/server"
import type { FetchProviderConfigParams } from "../types/integration-config.types"

export function useFetchProviderConfigQuery(
  params: FetchProviderConfigParams | null,
): UseQueryResult<ProviderConfigGateway, Error> {
  return useQuery<ProviderConfigGateway, Error>({
    queryKey: ["fetch-provider-config", params?.provider, params?.configId],
    queryFn: () => {
      if (!params) throw new Error("Params are required")
      return fetchProviderConfig(params)
    },
    enabled: !!params,
    ...queryClientParams,
  })
}
