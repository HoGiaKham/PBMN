import { IsArray, IsEnum, IsOptional, IsString } from "class-validator";
import { IntegrationProvider } from "src/shared/enums/integration.enums";

export class CheckAddressMappingsDto {
  @IsString()
  provinceId: string;

  @IsString()
  districtId: string;

  @IsString()
  wardId: string;

  @IsArray()
  @IsEnum(IntegrationProvider, { each: true })
  providers: IntegrationProvider[];
}

