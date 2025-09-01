import { getAllAccounts } from "@/features/account/services/account-service"
import { Account } from "@/features/account/types"
import { ACCOUNTS_QUERY_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

export function useAccountsQuery(): UseQueryResult<Account[], Error> {
  return useQuery<Account[], Error>({
    queryKey: [ACCOUNTS_QUERY_KEY],
    queryFn: () => getAllAccounts(),
    ...queryClientParams,
  })
}
