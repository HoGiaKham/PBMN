import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsString,
  ArrayMinSize,
  ArrayNotEmpty,
} from "class-validator";
import { Type } from "class-transformer";

/**
 * DTO cho việc đồng bộ quick reply templates từ channel nguồn sang các channel đích
 *
 * Flow:
 * 1. Lấy danh sách templates từ sourceChannelId (theo templateIds được chọn)
 * 2. Copy các templates (bao gồm cả messages và topic nếu có) vào các destinationChannelIds
 * 3. Nếu template có topic:
 *    - Tìm topic cùng tên trong destination channel
 *    - Nếu không có -> tạo topic mới với cùng tên và màu
 *    - Gắn template vào topic tương ứng
 * 4. Nếu replaceExisting = true và đã có template với cùng messages:
 *    - Update template đó
 * 5. Nếu replaceExisting = false:
 *    - Luôn tạo mới (vì template có thể trùng nội dung)
 */
export class SyncTemplatesDto {
  /**
   * Channel ID nguồn (nơi lấy templates)
   */
  @IsNotEmpty({ message: "Source channel ID không được để trống" })
  @Type(() => String)
  sourceChannelId: string;

  /**
   * Danh sách template IDs cần copy từ source channel
   */
  @IsArray({ message: "Template IDs phải là một mảng" })
  @ArrayNotEmpty({ message: "Phải chọn ít nhất một template để đồng bộ" })
  @IsString({ each: true, message: "Mỗi template ID phải là string (UUID)" })
  templateIds: string[];

  /**
   * Danh sách channel IDs đích (nơi copy templates vào)
   */
  @IsArray({ message: "Destination channel IDs phải là một mảng" })
  @ArrayMinSize(1, { message: "Phải chọn ít nhất một channel đích" })
  @IsString({ each: true, message: "Mỗi channel ID phải là string" })
  @Type(() => String)
  destinationChannelIds: string[];

  /**
   * Nếu true: Có thể update template nếu phát hiện trùng (dựa vào logic so sánh)
   * Nếu false: Luôn tạo mới template
   *
   * Note: Với templates, việc xác định "trùng" phức tạp hơn tags
   * Hiện tại sẽ luôn tạo mới, option này để mở rộng sau
   */
  @IsBoolean({ message: "Replace existing phải là boolean" })
  @IsNotEmpty({ message: "Replace existing không được để trống" })
  replaceExisting: boolean;

  /**
   * Nếu true: Đồng bộ hoàn toàn - xóa tất cả templates trong destination và tạo lại từ source
   * Destination sẽ giống hệt source (chỉ giữ lại các templates có trong templateIds)
   * Nếu false: Chỉ thêm templates được chọn, không xóa templates khác
   */
  @IsBoolean({ message: "Sync exact phải là boolean" })
  syncExact: boolean;
}
