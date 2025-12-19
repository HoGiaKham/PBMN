import { Transform } from "class-transformer";
import { IsBoolean, IsOptional, IsString } from "class-validator";
import { parseOptionalBoolean } from "src/common/helper/dto-transform.helper";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class FindUsersQueryDto extends PaginatedQuery {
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

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim() : undefined,
  )
  @IsOptional()
  @IsString()
  search?: string;

  @Transform(({ value }) => parseOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  isConnectAdChannel?: boolean;

  @Transform(({ value }) => parseOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  includeGroups?: boolean;

  @Transform(({ value }) => parseOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsUUID7()
  roleId?: string;

  @IsOptional()
  @IsUUID7()
  groupId?: string;
}
