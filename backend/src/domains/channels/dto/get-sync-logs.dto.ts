import { IsInt, IsOptional, Min } from "class-validator";
import { Type } from "class-transformer";

export class GetSyncLogsDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  channelId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  accountId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit?: number;
}

