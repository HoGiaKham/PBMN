import {
  getAllGroups,
  getGroupDetail,
} from "@/features/group-channel-chat/services/group-channel-chat.service"
import { GroupChannelChat } from "@/features/group-channel-chat/types/group-channel-chat.type"
import { GROUP_CHANNEL_CHAT_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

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

/**
 * ✅ Lấy chi tiết 1 group channel chat
 */
export function useGroupChannelChatDetailQuery(
  id: number,
): UseQueryResult<GroupChannelChat, Error> {
  return useQuery<GroupChannelChat, Error>({
    queryKey: [GROUP_CHANNEL_CHAT_KEY, id],
    queryFn: () => getGroupDetail(id),
    enabled: !!id, // chỉ gọi khi có id
    ...queryClientParams,
  })
}
