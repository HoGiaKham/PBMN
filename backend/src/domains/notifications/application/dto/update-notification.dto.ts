import { Type } from "class-transformer";
import { IsBoolean } from "class-validator";

export class UpdateNotifcationDto {
  @IsBoolean()
  @Type(() => Boolean)
  isRead: boolean = true;
}

