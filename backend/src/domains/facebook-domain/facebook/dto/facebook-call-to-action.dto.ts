import { Type } from "class-transformer";
import { IsObject, IsString, ValidateNested } from "class-validator";
import { FacebookCallToActionValueDto } from "./facebook-call-to-action-value.dto";

/**
 * CTA type: cho phép string bất kỳ để mở rộng,
 * nếu muốn hạn chế về sau, có thể thêm custom validator hoặc enum + whitelist.
 */
export class FacebookCallToActionDto {
  @IsString()
  type!: string; // vd: "MESSAGE_PAGE" | "LEARN_MORE" | ... | any string

  @IsObject()
  @ValidateNested()
  @Type(() => FacebookCallToActionValueDto)
  value!: FacebookCallToActionValueDto;
}
