import { IsString, IsNotEmpty } from "class-validator";

export class LookupCustomerDto {
  @IsString()
  @IsNotEmpty()
  phone: string;
}

