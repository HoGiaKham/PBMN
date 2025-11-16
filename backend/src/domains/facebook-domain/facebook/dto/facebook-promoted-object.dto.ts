import { IsOptional, IsString } from "class-validator";

/**
 * Promoted Object - đối tượng được tối ưu hoá
 * Thường dùng cho conversion/messages/lead
 */
export class FacebookPromotedObjectDto {
  /** Pixel theo dõi */
  @IsOptional()
  @IsString()
  pixel_id?: string;

  /** Trang Facebook liên kết */
  @IsOptional()
  @IsString()
  page_id?: string;

  /** App ID liên kết */
  @IsOptional()
  @IsString()
  app_id?: string;

  /** Product set cho catalog sales */
  @IsOptional()
  @IsString()
  product_set_id?: string;

  /** Sự kiện custom (PURCHASE, LEAD,...) */
  @IsOptional()
  @IsString()
  custom_event_type?: string;

  /** Offline conversion dataset */
  @IsOptional()
  @IsString()
  offline_conversion_data_set_id?: string;
}
