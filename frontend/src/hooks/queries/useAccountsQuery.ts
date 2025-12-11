import { getAllAccounts } from "@/features/account/services/account-service"
import type { Account } from "@/features/account/types"
import { ACCOUNTS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useAccountsQuery(): UseQueryResult<Account[], Error> {
  return useQuery<Account[], Error>({
    queryKey: [ACCOUNTS_KEY],
    queryFn: () => getAllAccounts(),
    ...queryClientParams,
  })
}
