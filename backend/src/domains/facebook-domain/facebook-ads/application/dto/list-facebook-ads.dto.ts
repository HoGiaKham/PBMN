import { Type } from "class-transformer";
import { IsOptional, IsString, IsNumber } from "class-validator";

export class ListFacebookAdsDto {
  /** Internal account id trong hệ thống mình */
  @Type(() => String)
  @IsString()
  internalAccountId: string;

  @IsOptional()
  @Type(() => String)
  @IsString()
  internalAdChannelId?: string;

  /** Account ID, ví dụ: act_123456 */
  @IsString()
  accountId: string;

  /**
   * ID chiến dịch Facebook (ví dụ "1234567890")
   */
  @IsOptional()
  @IsString()
  campaignId?: string;

  /**
   * ID nhóm quảng cáo Facebook (ví dụ "1234567890")
   */
  @IsOptional()
  @IsString()
  adsetId?: string;

  /** Override fields (nếu muốn) */
  @IsOptional()
  @IsString()
  fields?: string;

  /** Pagination */
  @IsOptional()
  @IsString()
  after?: string;

  @IsOptional()
  @IsString()
  before?: string;

  /** Limit (mặc định 25) */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;

  /** Search client-side theo tên */
  @IsOptional()
  @IsString()
  search?: string;

  /** Filter theo status (ACTIVE, PAUSED, DELETED, ARCHIVED) hoặc effective_status */
  @IsOptional()
  @IsString()
  status?: string;

  /** Filter theo effective_status */
  @IsOptional()
  @IsString()
  effective_status?: string;
}
