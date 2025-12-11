import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { AddressType } from "../../domain/entities/address-mapping.entity";

export class CreateAddressMappingDto {
  @IsEnum(AddressType)
  addressType: AddressType;

  @IsUUID7()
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
