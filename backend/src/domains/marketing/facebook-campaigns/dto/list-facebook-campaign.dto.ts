import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

/**
 * DTO: Data Transfer Object cho API lấy danh sách Facebook Campaigns
 * - Dùng cho query params trong request GET
 * - Kết hợp class-validator để validate dữ liệu đầu vào
 * - Kết hợp class-transformer để parse kiểu dữ liệu (vd: string → number)
 */
export class ListFacebookCampaignsDto {
  /**
   * ID tài khoản quảng cáo Facebook lưu trong hệ thống nội bộ
   */

  @Type(() => Number)
  @IsNumber()
  internalAccountId: number;

  /**
   * ID tài khoản quảng cáo Facebook
   * - Phải dạng "act_1234567890"  
   * - Bắt buộc phải có
   */
  @IsString()
  accountId: string;

  /**
   * Các fields cần lấy ở Facebook
   * - Phải dạng "name,id,state"  
   */
  @IsOptional()
  @IsString()
  fields: string;

  /**
   * Số lượng campaign tối đa cần lấy
   * - Không bắt buộc, nếu không truyền sẽ dùng default ở service
   * - Sử dụng @Type để parse string → number khi truyền qua query
   * - Validate: phải là số nguyên ≥ 1
   */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;

  /**
   * Cursor paging: lấy dữ liệu từ vị trí "sau" cursor này
   * - Dùng khi phân trang Facebook API
   */
  @IsOptional()
  @IsString()
  after?: string;

  /**
   * Cursor paging: lấy dữ liệu từ vị trí "trước" cursor này
   * - Dùng khi phân trang Facebook API
   */
  @IsOptional()
  @IsString()
  before?: string;

  /**
   * Từ khóa tìm kiếm theo tên campaign
   * - Filter phía server của bạn (Facebook API không hỗ trợ search trực tiếp theo name)
   */
  @IsOptional()
  @IsString()
  search?: string;
}
