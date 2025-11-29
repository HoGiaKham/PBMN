import { IsEnum, IsOptional, IsString } from "class-validator";
import { Type } from "class-transformer";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { AddressType } from "../../domain/entities/address-mapping.entity";

export class FindMappingsQueryDto extends PaginatedQuery {
  @IsOptional()
  @IsEnum(IntegrationProvider)
  provider?: IntegrationProvider;

  @IsOptional()
  @IsEnum(AddressType)
  addressType?: AddressType;

  @IsOptional()
  @IsString()
  provinceId?: string;

  @IsOptional()
  @IsString()
  districtId?: string;

  @IsOptional()
  @IsString()
  wardId?: string;

  @IsOptional()
  @IsString()
  search?: string;
}

