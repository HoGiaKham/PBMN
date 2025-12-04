import { IsEnum, IsOptional, IsString } from "class-validator";
import { IntegrationProvider } from "src/shared/enums/integration.enums";

export class GetMappedAddressesQueryDto {
  @IsEnum(IntegrationProvider)
  provider: IntegrationProvider;

  @IsOptional()
  @IsString()
  provinceId?: string; // Internal province ID để filter districts

  @IsOptional()
  @IsString()
  districtId?: string; // Internal district ID để filter wards
}

