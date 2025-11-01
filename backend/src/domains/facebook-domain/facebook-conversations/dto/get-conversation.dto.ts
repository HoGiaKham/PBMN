import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

/**
 * DTO cho việc lấy conversations theo channel ID (single chat)
 * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
 * Hỗ trợ filter theo: unread status, phone number, read by current user, time range
 * Note: tagIds chứa globalKeys (string[]) thay vì tag IDs (number[])
 */
export class GetConversationsByChannelDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagIds?: string[];

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  unread?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  hasPhone?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  readByMe?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  fromDate?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  toDate?: Date;
}

/**
 * DTO cho việc lấy conversations theo nhiều channel IDs (multi-chat)
 * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
 * Hỗ trợ filter theo: unread status, phone number, read by current user, time range
 * Note: tagIds chứa globalKeys (string[]) thay vì tag IDs (number[])
 */
export class GetConversationsByIdsDto extends PaginatedQuery {
  @IsArray()
  @IsNumber({}, { each: true })
  groupIds: number[];

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tagIds?: string[];

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  unread?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  hasPhone?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  readByMe?: boolean;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  fromDate?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  toDate?: Date;
}
