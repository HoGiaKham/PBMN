import { PageWelcomeMessage } from "src/domains/marketing/facebok-page-welcome-messages/entities/facebook-page-welcome-message.entity";
import { TemplateCampaign } from "src/domains/marketing/template-campaigns/entities/template-campaign.entity";

export interface AdCreatorJob {
  jobId: number;
  batchId: number;
  accountId: number;
  providerAccountId: string;

  adChannelId: number;

  providerAdChannelId: string;
  userId: number;
  message?: string;
  title?: string;
  linkDescription?: string;
  media: {
    url: string;
  };
  image?: {
    url: string;
  };
  templateCampaign: TemplateCampaign;
  pageWelcomeMessage?: PageWelcomeMessage;
}
