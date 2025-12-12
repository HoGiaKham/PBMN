import type { AdChannel } from "@/features/channel/types"
import type { FacebookAdAccount } from "../../facebook/types/facebook-ad-account.type"
import { AccountAdChannelRole } from "@/lib/shared/enums"

export interface FacebookAdAccountWithStatus extends FacebookAdAccount {
  isConnected?: boolean
  initialConnected?: boolean
  adChannel?: AdChannel & {
    accountAdChannelId?: string
    roles?: AccountAdChannelRole[]
  }
}
