import { DevicePlatform } from "src/domains/facebook-domain/facebook/types";
import { PageWelcomeMessage } from "src/domains/page-welcome-message/domain/entities/page-welcome-message.entity";
import { TemplateCampaign } from "src/domains/template-campaigns/domain/entities/template-campaign.entity";

export interface AdCreatorJob {
  jobId: string;
  batchId: string;
  accountId: string;
  providerAccountId: string;
  adChannelId: string;
  providerAdChannelId: string;
  userId: string;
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
    id: string;
    url: string;
    image: string;
  };

  image?: {
    url?: string;
    hash?: string;
  };
}

export interface FacebookConversionPurchaseJob {
  orderId: string;
}
