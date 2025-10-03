import { FacebookAdAccount } from "src/domains/facebook-domain/facebook/types";

export interface SyncAccountJob {
  userId: number;
  accountId: number;
  accessToken: string;
}

export interface SyncAdAccountJob {
  userId: number;
  accountId: number;
  accessToken: string;
  adChannels: FacebookAdAccount[];
}

export interface SyncCampaignsJob {
  userId: number;
  accountId: number;
  channelId: number;
  providerChannelId: string;
  accessToken: string;
}
