import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";
import { parseOptionalBoolean } from "src/common/helper/dto-transform.helper";

export class FindUsersQueryDto {
  @Transform(({ value }) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
  })
  @IsInt()
  @Min(1)
  page = 1;

  @Transform(({ value }) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return 20;
    const normalized = Math.floor(parsed);
    if (normalized < 1) return 1;
    if (normalized > 100) return 100;
    return normalized;
  })
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : undefined,
  )
  @IsOptional()
  @IsString()
  username?: string;

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : undefined,
  )
  @IsOptional()
  @IsString()
  fullName?: string;

  @Transform(({ value }) => parseOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  isConnectAdChannel?: boolean;
}
