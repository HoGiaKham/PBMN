import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsOptional,
  IsString
} from "class-validator";
import { parseOptionalBoolean } from "src/common/helper/dto-transform.helper";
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

  @Transform(({ value }) => parseOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  isConnectAdChannel?: boolean;
}
