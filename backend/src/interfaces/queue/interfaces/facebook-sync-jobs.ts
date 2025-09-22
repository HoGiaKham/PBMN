import { FacebookAdAccount } from "src/domains/facebook-domain/facebook/types/facebook-ad-account.type";

export interface SyncAdAccountJob {
  userId: number;
  accountId: number;
  accessToken: string;
  facebookAdAccount: FacebookAdAccount;
}

export interface SyncCampaignsJob {
  userId: number;
  accountId: number;
  channelId: number;
  providerChannelId: string;
  accessToken: string;
}
