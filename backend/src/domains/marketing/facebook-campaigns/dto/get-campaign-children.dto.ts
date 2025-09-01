export class GetCampaignChildrenDto {
  internalAccountId!: number;
  campaignId!: string;
  campaignFields?: string;
  adsetFields?: string;
  adFields?: string;
}
