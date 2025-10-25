import { Transform } from "class-transformer";
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

/**
 * DTO cho việc lấy conversations theo channel ID (single chat)
 * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
 * Hỗ trợ filter theo: unread status, phone number, read by current user
 */
export class GetConversationsByChannelDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  tagIds?: number[];

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  unread?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  hasPhone?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  readByMe?: boolean;
}

/**
 * DTO cho việc lấy conversations theo nhiều channel IDs (multi-chat)
 * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
 * Hỗ trợ filter theo: unread status, phone number, read by current user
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
  @IsNumber({}, { each: true })
  tagIds?: number[];

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  unread?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  hasPhone?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  readByMe?: boolean;
}
