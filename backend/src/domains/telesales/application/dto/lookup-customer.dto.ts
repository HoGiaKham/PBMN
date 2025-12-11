import { IsOptional, IsString, IsArray } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";

export class LookupCustomerDto {
  @IsOptional()
  @IsUUID7()
  customerId?: string; // Nếu có customerId, tìm customer theo ID

  @IsOptional()
  @IsString()
  psid?: string; // Tìm customer theo psid

  @IsOptional()
  @IsString()
  conversationId?: string; // Tìm customer theo conversationId

  @IsOptional()
  @IsArray()
  phones?: PhoneNumberVariants; // Tìm customer theo danh sách số điện thoại
}
