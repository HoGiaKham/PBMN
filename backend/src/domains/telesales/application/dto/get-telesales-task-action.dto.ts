import { IsBoolean, IsNumber, IsOptional, Min } from "class-validator";
import { Type } from "class-transformer";

export class GetTelesalesTaskActionDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;
}

