import { getAllGroups } from "@/features/group-channel-chat/services/group-channel-chat.service"
import type { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { GROUP_CHANNEL_CHAT_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

/**
 * ✅ Lấy danh sách tất cả group channel chat
 */
export function useGroupChannelChatsQuery(): UseQueryResult<GroupChannelChat[], Error> {
  return useQuery<GroupChannelChat[], Error>({
    queryKey: [GROUP_CHANNEL_CHAT_KEY],
    queryFn: () => getAllGroups(),
    ...queryClientParams,
  })
}
