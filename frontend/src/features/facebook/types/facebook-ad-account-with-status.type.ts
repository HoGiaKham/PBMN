import { AdChannel } from "@/features/channel/types"
import { FacebookAdAccount } from "./facebook-ad-account.type"

export interface FacebookAdAccountWithStatus extends FacebookAdAccount {
  isConnected?: boolean
  initialConnected?: boolean
  adChannel?: AdChannel
}
