import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { IsBoolean, IsOptional, IsString } from "class-validator";
import { Type, Transform } from "class-transformer";

export class GetTelesalesTaskActivityDto extends PaginatedQuery {
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Transform(({ value }) => {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      value === "__none__"
    ) {
      return null;
    }
    return value;
  })
  @IsString()
  fromStatusId?: string | null;

  @IsOptional()
  @Transform(({ value }) => {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      value === "__all__"
    ) {
      return undefined;
    }
    return value;
  })
  @IsString()
  toStatusId?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (
      value === undefined ||
      value === null ||
      value === "" ||
      value === "__all__"
    ) {
      return undefined;
    }
    return value;
  })
  @IsString()
  actionId?: string;
}
