import {
  IsString,
  IsOptional,
  IsEnum,
  IsEmail,
  IsArray,
  ValidateNested,
  IsObject,
} from "class-validator";
import { Type } from "class-transformer";
import {
  CustomerSource,
  CustomerType,
  CustomerStatus,
} from "src/shared/enums/customer.enums";
import { CustomerMetadata } from "../entities/customer.entity";

class PhoneDto {
  @IsString()
  internationalNumber: string; // Số điện thoại quốc tế (ví dụ: "+84")

  @IsString()
  formattedNumber: string; // Số điện thoại đã format (ví dụ: "098888...")
}

class AddressDto {
  @IsOptional()
  @IsString()
  street1?: string;

  @IsOptional()
  @IsString()
  street2?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  postalCode?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  isDefault?: boolean;
}

export class CreateCustomerDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsEnum(CustomerSource)
  source?: CustomerSource;

  @IsOptional()
  @IsEnum(CustomerType)
  type?: CustomerType;

  @IsOptional()
  @IsEnum(CustomerStatus)
  status?: CustomerStatus;

  @IsOptional()
  @IsString()
  psid?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PhoneDto)
  phones?: PhoneDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddressDto)
  addresses?: AddressDto[];

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsObject()
  metadata?: CustomerMetadata;
}
