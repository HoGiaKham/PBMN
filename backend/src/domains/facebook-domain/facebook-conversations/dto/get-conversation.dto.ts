import { Transform } from "class-transformer";
import { IsArray, IsNumber, IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

/**
 * DTO cho việc lấy conversations theo channel ID (single chat)
 * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
 */
export class GetConversationsByChannelDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsArray()
  @IsNumber({}, { each: true })
  tagIds?: number[];
}

/**
 * DTO cho việc lấy conversations theo nhiều channel IDs (multi-chat)
 * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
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
}
