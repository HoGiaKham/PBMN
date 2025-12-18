import { IsArray, IsOptional, IsString } from "class-validator";

export class WebhookSubscriptionDto {
  @IsString()
  pageId: string;

  @IsString()
  accessToken: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  subscribedFields?: string[];

  @IsOptional()
  @IsString()
  callbackUrl?: string;
}

export class WebhookUnsubscriptionDto {
  @IsString()
  pageId: string;

  @IsString()
  accessToken: string;
}

export class AdAccountWebhookSubscriptionDto {
  @IsArray()
  @IsString({ each: true })
  adAccountIds: string[];

  @IsString()
  accessToken: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  subscribedFields?: string[];
}

export class AdAccountWebhookBatchResponse {
  success: boolean;
  message: string;
  adAccountIds: string[];
  subscribedFields?: string[];
  results?: Array<{
    code: number;
    body: any;
    headers?: any;
  }>;
}

export class WebhookSubscriptionResponse {
  success: boolean;
  message: string;
  pageId: string;
  subscribedFields?: string[];
  webhookStatus?: string;
  subscribedApps?: Array<{
    id: string;
    name: string;
    subscribedFields: string[];
  }>;
  activeConnections?: number; // Number of active account_channel connections
}

