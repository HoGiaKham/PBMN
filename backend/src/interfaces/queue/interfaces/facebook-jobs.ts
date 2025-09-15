export interface AdCreatorJob {
  accountId: number;

  providerAccountId: string;

  adChannelId: number;

  providerAdChannelId: string;
  userId: number;
  message?: string;
  title?: string;
  linkDescription?: string;
  media?: {
    url: string;
  };
  templateCampaign: any;
  pageWelcomeMessage: any;
}
