import { AccountAdChannelRole } from "@/lib/shared/enums"

export interface UpdateAccountAdChannelRolesPayload {
  accountAdChannelIds: string[]
  role: AccountAdChannelRole
  assign: boolean
}

