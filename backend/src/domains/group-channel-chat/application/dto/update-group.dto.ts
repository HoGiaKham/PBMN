import { IsNotEmpty, IsString } from "class-validator";

/**
 * DTO cập nhật group
 */
export class UpdateGroupDto {
  @IsString()
  @IsNotEmpty()
  name: string;
}
