import { IsEnum, IsString, IsOptional } from "class-validator";
import { IntegrationProvider } from "src/shared/enums/integration.enums";

export class FetchProviderConfigDto {
  @IsEnum(IntegrationProvider)
  provider: IntegrationProvider;

  @IsString()
  configId: string;

  @IsString()
  token: string;

  @IsOptional()
  @IsString()
  clientSource?: string; // Client source cho GHTK (format: number)
}

