import { GetNotificationsDto } from "@/features/notification/dto/get-notifications.dto"
import { getNotifications } from "@/features/notification/services/notification-service"
import { Notification } from "@/features/notification/types/notification.type"
import { NOTIFICATIONS_QUERY_KEY } from "@/lib/constants"
import { PaginationResult } from "@/lib/types"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

export function useNotificationsQuery(
  params: Partial<GetNotificationsDto>,
): UseQueryResult<PaginationResult<Notification>, Error> {
  return useQuery<PaginationResult<Notification>, Error>({
    queryKey: [NOTIFICATIONS_QUERY_KEY, params],
    queryFn: () => getNotifications(params),
    staleTime: 1000 * 60 * 2,
    retry: 1,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  })
}
