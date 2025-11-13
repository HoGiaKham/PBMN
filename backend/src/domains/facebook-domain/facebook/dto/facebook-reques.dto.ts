import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString } from "class-validator";

export class FacebookRequestDto {
  /** ID tài khoản quảng cáo Facebook lưu trong hệ thống nội bộ */
  @IsOptional()
  @Type(() => String)
  @IsString()
  internalAccountId?: string | null;

  /** ID tài khoản quảng cáo Facebook lưu trong hệ thống nội bộ */
  @IsOptional()
  @Type(() => String)
  @IsString()
  internalAdChannelId?: string | null;

  /** ID tài khoản quảng cáo Facebook (thường dạng act_1234567890) */
  @IsOptional()
  @IsString()
  accountId?: string | null;

  /** ID trang Facebook lưu trong hệ thống nội bộ */
  @IsOptional()
  @Type(() => String)
  @IsString()
  internalChannelId?: string | null;

  /** ID trang Facebook (thường dạng 1234567890) */
  @IsOptional()
  @IsString()
  pageId?: string | null;

  /** Danh sách fields sẽ được lấy ở Backend (có thể là chuỗi CSV) */
  @IsOptional()
  @IsString()
  fields?: string | null;

  /** Giới hạn số lượng campaign trả về */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number;

  /** Cursor paging: lấy dữ liệu từ sau cursor này */
  @IsOptional()
  @IsString()
  after?: string;

  /** Cursor paging: lấy dữ liệu từ trước cursor này */
  @IsOptional()
  @IsString()
  before?: string;

  /** Từ khóa tìm kiếm theo tên campaign (filter phía BE) */
  @IsOptional()
  @IsString()
  search?: string;

  /** Access token để gọi Facebook Graph API */
  @IsOptional()
  @IsString()
  accessToken?: string;
}
