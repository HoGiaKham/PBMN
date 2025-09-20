import { DevicePlatform } from "src/domains/facebook/types";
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
  timeStart?: string;
  useGlobal?: boolean;
  globalConfig: {
    pageId?: string;
    message?: string;
    title?: string;
    linkDescription?: string;
    timeStart?: string;
    templateCampaign: TemplateCampaign;
    pageWelcomeMessage?: PageWelcomeMessage;
    enableRandomAge?: boolean;
    ageMinFrom?: number;
    ageMinTo?: number;
    ageMaxFrom?: number;
    ageMaxTo?: number;
    enableRandomBudget?: boolean;
    budgetFrom?: number;
    budgetTo?: number;
    genders?: (1 | 2)[];
    devicePlatform?: DevicePlatform;
  };

  media: {
    url: string;
  };
  image?: {
    url: string;
  };
}
