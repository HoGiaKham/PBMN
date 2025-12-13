export interface UserChatStatisticRequest {
  fromDate: Date
  toDate: Date
  groupId?: string
  channelId?: string
}

export interface ChannelStatistic {
  channelId: string
  providerId: string
  providerName: string
  messageCount: number
}

export interface UserChatStatisticItem {
  userId: string
  fullName: string
  messageCount: number
  percentage: number
  channels?: ChannelStatistic[]
}

export interface UserChatStatisticGroup {
  groupId: string
  groupName: string
  totalMessages: number
  users: UserChatStatisticItem[]
  channels?: ChannelStatistic[]
}

export interface UserChatStatisticResponse {
  range: {
    fromDate: string
    toDate: string
  }
  groups: UserChatStatisticGroup[]
}

export interface GroupListItem {
  groupId: string
  groupName: string
}

export interface ChannelListItem {
  channelId: string
  providerId: string
  providerName: string
}

export interface GetGroupsResponse {
  groups: GroupListItem[]
}

export interface GetChannelsResponse {
  channels: ChannelListItem[]
}
