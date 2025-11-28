import { IsEnum, IsString, IsUUID, IsObject, IsOptional, MinLength } from "class-validator";
import { AddressType } from "../../domain/entities/address-mapping.entity";
import { IntegrationProvider } from "src/shared/enums/integration.enums";

export class CreateAddressMappingDto {
  @IsEnum(AddressType)
  addressType: AddressType;

  @IsUUID()
  internalId: string;

  @IsEnum(IntegrationProvider)
  provider: IntegrationProvider;

  @IsString()
  @MinLength(1)
  providerAddressId: string;

  @IsOptional()
  @IsString()
  providerAddressName?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

