import { Transform, Type } from "class-transformer";
import {
  IsArray,
  IsBoolean,
  IsDate,
  IsIn,
  IsOptional,
  IsString,
} from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

/**
 * DTO cho việc lấy conversations theo scope (channel hoặc group)
 * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
 * Hỗ trợ filter theo: unread status, phone number, read by current user, time range
 * Note: tagIds chứa globalKeys (string[]) thay vì tag IDs (number[])
 */
export class GetConversationsSearchDto extends PaginatedQuery {
  @Transform(({ value }) =>
    value === undefined || value === null ? undefined : value.toString(),
  )
  @IsString()
  id: string;

  @Transform(({ value }) =>
    value === undefined || value === null ? undefined : value.toString(),
  )
  @IsString()
  @IsIn(["channel", "group"])
  type: "channel" | "group";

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

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === "") {
      return undefined;
    }
    if (Array.isArray(value)) {
      return value
        .map((item) => item.toString().trim())
        .filter((item) => item.length > 0);
    }
    if (typeof value === "string") {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0);
    }
    return [value.toString().trim()].filter((item) => item.length > 0);
  })
  @IsArray()
  @IsString({ each: true })
  adIds?: string[];

  @IsOptional()
  @Transform(({ value }) =>
    value === undefined || value === null || value === ""
      ? undefined
      : value.toString(),
  )
  @IsString()
  @IsIn(["inbox", "comment"])
  conversationType?: "inbox" | "comment";

  @IsOptional()
  @Transform(({ value }) => value === "true" || value === true)
  @IsBoolean()
  assignedToMe?: boolean;
}
