import { IsEnum, IsString, IsObject, IsOptional, IsBoolean, IsNumber, MinLength } from "class-validator";
import { IntegrationProvider, IntegrationType } from "src/shared/enums/integration.enums";

export class CreateIntegrationConfigDto {
  @IsEnum(IntegrationProvider)
  provider: IntegrationProvider;

  @IsOptional()
  @IsEnum(IntegrationType)
  type?: IntegrationType; // Auto-detect từ provider nếu không cung cấp

  @IsString()
  @MinLength(1)
  name: string;

  @IsObject()
  config: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  priority?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

