import { FacebookAdAccount } from "src/domains/facebook-domain/facebook/types";
import { FacebookPage } from "src/domains/facebook-domain/facebook/types/facebook-page.type";

export interface SyncAccountJob {
  userId: number;
  accountId: number;
  accessToken: string;
  expiresAt: Date;
}

export interface SyncAdAccountJob {
  userId: number;
  accountId: number;
  accessToken: string;
  adChannels: FacebookAdAccount[];
}

export interface SyncPageJob {
  userId: number;
  channelId: number;
  accountId: number;
  accessToken: string;
  page: FacebookPage;
  currentUrl?: string | null;
  retry?: number;
  apiRetry?: number;
  syncLogId?: number;
  processedCount?: number;
  latestMessageAt?: string;
}

export interface SyncCampaignsJob {
  userId: number;
  accountId: number;
  channelId: number;
  providerChannelId: string;
  accessToken: string;
}
