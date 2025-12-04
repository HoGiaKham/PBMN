export interface UserChatStatisticRequest {
  fromDate: Date
  toDate: Date
  userId?: string
}

export interface UserChatStatisticItem {
  userId: string
  fullName: string
  messageCount: number
  percentage: number
}

export interface UserChatStatisticGroup {
  groupId: string
  groupName: string
  totalMessages: number
  users: UserChatStatisticItem[]
}

export interface UserChatStatisticResponse {
  range: {
    fromDate: string
    toDate: string
  }
  groups: UserChatStatisticGroup[]
}

