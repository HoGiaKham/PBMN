import { Type } from "class-transformer";
import { IsInt, Min } from "class-validator";

export class ChannelCommentsQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit = 50;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset = 0;
}


