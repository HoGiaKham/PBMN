import { IsOptional, IsString } from "class-validator";
import { FindAddressQueryDto } from "./find-address-query.dto";

export class FindWardsQueryDto extends FindAddressQueryDto {
  @IsOptional()
  @IsString()
  districtId?: string;
}

