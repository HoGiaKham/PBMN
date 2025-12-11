import { getAllAccountsWithAdChannels } from "@/features/account/services/account-service"
import type { AccountWithAdChannels } from "@/features/account/types"
import { ACCOUNTS_AD_CHANNELS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useAccountsWithAdChannelsQuery({
  isActive,
}: {
  isActive?: boolean
}): UseQueryResult<AccountWithAdChannels[], Error> {
  return useQuery<AccountWithAdChannels[], Error>({
    queryKey: [ACCOUNTS_AD_CHANNELS_KEY],
    queryFn: () => getAllAccountsWithAdChannels(isActive),
    ...queryClientParams,
  })
}
