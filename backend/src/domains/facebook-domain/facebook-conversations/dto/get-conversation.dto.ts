import { Transform } from "class-transformer";
import { IsNumber, IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

/**
 * DTO cho việc lấy conversations theo channel ID (single chat)
 * Hỗ trợ search theo: tên user, tên channel, ID channel
 */
export class GetConversationsByChannelDto extends PaginatedQuery {
  @IsOptional()
  @IsString()
  search?: string;
}

/**
 * DTO cho việc lấy conversations theo nhiều channel IDs (multi-chat)
 * Hỗ trợ search theo: tên user, tên channel, ID channel
 */
export class GetConversationsByIdsDto extends PaginatedQuery {
  @Transform(({ value }) => {
    try {
      const arr = JSON.parse(value);
      return Array.isArray(arr) ? arr.map(Number) : [];
    } catch {
      return [];
    }
  })
  @IsNumber({}, { each: true })
  groupIds: number[];

  @IsOptional()
  @IsString()
  search?: string;
}
