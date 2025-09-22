import {
  FacebookAd,
  FacebookAdset,
  FacebookCampaign,
} from "src/domains/facebook-domain/facebook/types";

export type CampaignChildrenResult = {
  campaign: FacebookCampaign;
  adsets: FacebookAdset[];
  ads: FacebookAd[];
  adsByAdset: Record<string, FacebookAd[]>;
};
