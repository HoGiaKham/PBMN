import { Type } from 'class-transformer';
import { IsOptional, IsString, IsNumber } from 'class-validator';

export class ListFacebookAdsDto {
  /** Account ID, ví dụ: act_123456 */
  @IsString()
  accountId: string;

  /** Internal account id trong hệ thống mình */
  @Type(() => Number)
  @IsNumber()
  internalAccountId: number;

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
}
