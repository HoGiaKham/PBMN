import type { AdChannel } from "@/features/channel/types"
import type { AccountAdChannel } from "@/features/channel/types/account-ad-channel.type"
import type { Account } from "./account"

export interface AccountWithAdChannels extends Account {
  accountAdChannels: (AccountAdChannel & {
    adChannel: AdChannel
  })[]
}
