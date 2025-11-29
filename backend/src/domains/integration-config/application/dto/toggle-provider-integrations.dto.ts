import { IsBoolean } from "class-validator";

export class ToggleProviderIntegrationsDto {
  @IsBoolean()
  isActive: boolean;
}

