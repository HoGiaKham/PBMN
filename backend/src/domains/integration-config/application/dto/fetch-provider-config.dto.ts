import { IsEnum, IsString } from "class-validator";
import { IntegrationProvider } from "src/shared/enums/integration.enums";

export class FetchProviderConfigDto {
  @IsEnum(IntegrationProvider)
  provider: IntegrationProvider;

  @IsString()
  token: string;
}

