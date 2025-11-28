import { IsUUID, IsEnum } from "class-validator";
import { IntegrationProvider } from "src/shared/enums/integration.enums";

export class MapAddressDto {
  @IsUUID()
  provinceId: string;

  @IsUUID()
  districtId: string;

  @IsUUID()
  wardId: string;

  @IsEnum(IntegrationProvider)
  provider: IntegrationProvider;
}

