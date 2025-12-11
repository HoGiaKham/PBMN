import type { AccountChannel, Channel } from "../types"

export type AllowedChannelDto = {
  channel: Channel
  accountChannel: Pick<
    AccountChannel,
    | "id"
    | "accountId"
    | "isActive"
    | "tasks"
    | "businessId"
    | "businessName"
    | "accessToken"
    | "createdAt"
    | "updatedAt"
  >
}
