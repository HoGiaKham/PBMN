import { GetNotificationsDto } from "@/features/notification/dto/get-notifications.dto"
import { getNotifications } from "@/features/notification/services/notification-service"
import { Notification } from "@/features/notification/types/notification.type"
import { NOTIFICATIONS_KEY } from "@/lib/constants"
import { PaginatedResult } from "@/lib/shared/types"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

export function useNotificationsQuery(
  params: Partial<GetNotificationsDto>,
): UseQueryResult<PaginatedResult<Notification>, Error> {
  return useQuery<PaginatedResult<Notification>, Error>({
    queryKey: [NOTIFICATIONS_KEY, params],
    queryFn: () => getNotifications(params),
    staleTime: 1000 * 60 * 2,
    retry: 1,
    refetchOnWindowFocus: false,
    placeholderData: (prev) => prev,
  })
}
