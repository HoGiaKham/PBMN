import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  ArrayMinSize,
  ArrayNotEmpty,
} from "class-validator";

/**
 * DTO cho việc đồng bộ tags từ channel nguồn sang các channel đích
 *
 * Flow:
 * 1. Lấy danh sách tags từ sourceChannelId (theo tagIds được chọn)
 * 2. Copy các tags đó vào các destinationChannelIds
 * 3. Nếu tag đã tồn tại (cùng name) trong destination:
 *    - replaceExisting = true: Update color và các thuộc tính khác
 *    - replaceExisting = false: Skip tag đó
 * 4. Giữ nguyên globalKey để tags có thể được filter chung
 */
export class SyncTagsDto {
  /**
   * Channel ID nguồn (nơi lấy tags)
   */
  @IsNumber()
  @IsNotEmpty({ message: "Source channel ID không được để trống" })
  sourceChannelId: number;

  /**
   * Danh sách tag IDs cần copy từ source channel
   */
  @IsArray({ message: "Tag IDs phải là một mảng" })
  @ArrayNotEmpty({ message: "Phải chọn ít nhất một tag để đồng bộ" })
  @IsNumber({}, { each: true, message: "Mỗi tag ID phải là số" })
  tagIds: number[];

  /**
   * Danh sách channel IDs đích (nơi copy tags vào)
   */
  @IsArray({ message: "Destination channel IDs phải là một mảng" })
  @ArrayMinSize(1, { message: "Phải chọn ít nhất một channel đích" })
  @IsNumber(
    {},
    { each: true, message: "Mỗi destination channel ID phải là số" },
  )
  destinationChannelIds: number[];

  /**
   * Nếu true: Update tag đã tồn tại trong destination (cùng name)
   * Nếu false: Skip tag đã tồn tại, chỉ tạo mới những tag chưa có
   */
  @IsBoolean({ message: "Replace existing phải là boolean" })
  @IsNotEmpty({ message: "Replace existing không được để trống" })
  replaceExisting: boolean;

  /**
   * Nếu true: Đồng bộ hoàn toàn - xóa tất cả tags trong destination và tạo lại từ source
   * Destination sẽ giống hệt source (chỉ giữ lại các tags có trong tagIds)
   * Nếu false: Chỉ thêm/cập nhật tags được chọn, không xóa tags khác
   */
  @IsBoolean({ message: "Sync exact phải là boolean" })
  syncExact: boolean;
}
