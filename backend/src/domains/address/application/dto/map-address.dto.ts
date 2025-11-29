import { IsEnum } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { IntegrationProvider } from "src/shared/enums/integration.enums";

export class MapAddressDto {
  @IsUUID7()
  provinceId: string;

  @IsUUID7()
  districtId: string;

  @IsUUID7()
  wardId: string;

  @IsEnum(IntegrationProvider)
  provider: IntegrationProvider;
}

