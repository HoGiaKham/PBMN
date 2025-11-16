import {
  IsArray,
  ValidateNested,
  IsUUID,
  IsOptional,
  IsString,
  IsBoolean,
  IsInt,
  IsObject,
  Min,
  Length,
} from "class-validator";
import { Type } from "class-transformer";

class BulkUpdateActivityItemDto {
  @IsUUID()
  id: string;

  @IsOptional()
  @IsUUID()
  fromStatusId?: string;

  @IsOptional()
  @IsUUID()
  toStatusId?: string;

  @IsOptional()
  @IsString()
  @Length(1, 255)
  label?: string;

  @IsOptional()
  @IsString()
  @Length(1, 100)
  action?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  orderIndex?: number;

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class BulkUpdateTelesalesTaskActivityDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkUpdateActivityItemDto)
  activities: BulkUpdateActivityItemDto[];
}

