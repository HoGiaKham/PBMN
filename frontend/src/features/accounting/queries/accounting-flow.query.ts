import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { getAccountingFlows } from "../services/accounting-flow.service"
import { queryClientParams } from "@/lib/server"
import type { AccountingFlow } from "../types/accounting-flow.types"

export function useAccountingFlowsQuery(): UseQueryResult<AccountingFlow[], Error> {
  return useQuery<AccountingFlow[], Error>({
    queryKey: ["accounting-flows"],
    queryFn: async () => {
      const res = await getAccountingFlows()
      return res || []
    },
    ...queryClientParams,
  })
}
