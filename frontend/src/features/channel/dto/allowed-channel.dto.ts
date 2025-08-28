import { AccountChannel, Channel } from "../types"

export type AllowedChannelDto = {
  channel: Channel
  accountChannel: Pick<
    AccountChannel,
    | "id"
    | "isActive"
    | "tasks"
    | "businessId"
    | "businessName"
    | "accessToken"
    | "createdAt"
    | "updatedAt"
  >
}
