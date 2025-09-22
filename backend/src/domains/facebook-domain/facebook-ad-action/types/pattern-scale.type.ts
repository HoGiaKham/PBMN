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

export interface ScalePattern {
  size: number; // số lượng ads trong nhóm
  ids: string[]; // danh sách id ads
  pattern: string; // tên pattern, ví dụ "1-2-1"
}
