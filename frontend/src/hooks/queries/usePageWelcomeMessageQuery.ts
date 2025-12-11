import { getPageWelcomeMessages } from "@/features/marketing/facebook-page-welcome-message/services/facebook-page-welcome-message.service"
import type { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import { PAGE_WELCOME_MESSAGES_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function usePageWelcomeMessagesQuery({
  page = 1,
  limit = 10,
}): UseQueryResult<PaginatedResult<PageWelcomeMessage>, Error> {
  return useQuery<PaginatedResult<PageWelcomeMessage>, Error>({
    queryKey: [PAGE_WELCOME_MESSAGES_KEY, page, limit],
    queryFn: () => getPageWelcomeMessages(page, limit),
    ...queryClientParams,
  })
}
