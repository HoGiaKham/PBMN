import { AccountChannelRole } from "@/lib/shared/enums"

export interface UpdateAccountChannelRolesPayload {
  accountChannelIds: string[]
  role: AccountChannelRole
  assign: boolean
}

