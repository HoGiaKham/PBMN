import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import type { IntegrationConfig } from "../types"
import { getIntegrationConfigs } from "../services/integration-config.service"
import { queryClientParams } from "@/lib/server"

export function useIntegrationConfigsQuery(): UseQueryResult<IntegrationConfig[], Error> {
  return useQuery<IntegrationConfig[], Error>({
    queryKey: [],
    queryFn: () => getIntegrationConfigs(),
    ...queryClientParams,
  })
}
