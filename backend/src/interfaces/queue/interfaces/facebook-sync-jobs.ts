import { FacebookAdAccount } from "src/domains/facebook-domain/facebook/types";
import { FacebookPage } from "src/domains/facebook-domain/facebook/types/facebook-page.type";

export interface SyncAccountJob {
  userId: string;
  accountId: string;
  accessToken: string;
  expiresAt: Date;
}

export interface SyncAdAccountJob {
  userId: string;
  accountId: string;
  accessToken: string;
  adChannels: FacebookAdAccount[];
}

export interface SyncPageJob {
  userId: string;
  channelId: string;
  accountId: string;
  accessToken: string;
  page: FacebookPage;
  currentUrl?: string | null;
  retry?: number;
  apiRetry?: number;
  syncLogId?: string;
  processedCount?: number;
  latestMessageAt?: string;
}

export interface SyncCampaignsJob {
  userId: string;
  accountId: string;
  channelId: string;
  providerChannelId: string;
  accessToken: string;
}
