import { IsNotEmpty, IsString } from "class-validator";

/**
 * DTO để toggle block/unblock user trong channel
 */
export class ToggleBlockUserDto {
  @IsString()
  @IsNotEmpty()
  psid: string; // Facebook PSID của user cần block/unblock
}

