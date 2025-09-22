import { Type } from "class-transformer";
import { IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

/**
 * DTO: Query params cho API lấy danh sách Facebook Adsets
 * - Dùng cho endpoint GET /facebook/adsets
 * - Kết hợp class-validator + class-transformer để validate/parse
 */
export class ListFacebookAdsetsDto {
  /**
   * ID tài khoản quảng cáo nội bộ (hệ thống của bạn)
   */
  @Type(() => Number)
  @IsNumber()
  internalAccountId: number;

  /**
   * ID tài khoản quảng cáo Facebook (ví dụ "act_1234567890")
   */
  @IsString()
  accountId: string;

  /**
   * ID chiến dịch Facebook (ví dụ "1234567890")
   */
  @IsOptional()
  @IsString()
  campaignId?: string;

  /**
   * Các fields cần lấy từ Graph API (ví dụ "id,name,status,...")
   */
  @IsOptional()
  @IsString()
  fields?: string;

  /**
   * Số lượng adset tối đa cần lấy (mặc định dùng trong service)
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;

  /** Cursor paging: bắt đầu sau cursor này */
  @IsOptional()
  @IsString()
  after?: string;

  /** Cursor paging: bắt đầu trước cursor này */
  @IsOptional()
  @IsString()
  before?: string;

  /**
   * Tìm kiếm theo tên adset (filter phía server của bạn)
   */
  @IsOptional()
  @IsString()
  search?: string;
}
