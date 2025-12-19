import { IsString, IsUUID } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class ApproveLadiPageDto {
  @IsString()
  @IsUUID7()
  flowId: string; // ID của flow cần gán cho LadiPage
}

