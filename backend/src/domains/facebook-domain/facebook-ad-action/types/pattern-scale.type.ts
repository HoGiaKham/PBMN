export type AdsetConfig = {
  ads: number[]; // index của ads trong group
};

export type CampaignConfig = {
  adsets: AdsetConfig[];
};

export type PatternConfig = {
  name: string;
  structure: CampaignConfig[];
};

export type GroupKey = {
  pageId: string;
  campaignObjective: string;
  adsetOptimizationGoal: string;
};
