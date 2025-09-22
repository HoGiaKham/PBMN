import { Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from "class-validator";
import { DistanceUnit, LocationType } from "../types";

export class FacebookCityDto {
  @IsString() key!: string;

  @IsOptional() @IsInt() @Min(1) radius?: number;

  @IsOptional()
  @IsEnum(DistanceUnit)
  distance_unit?: DistanceUnit;
}

export class FacebookRegionDto {
  @IsString() key!: string;
}

export class FacebookGeoLocationDto {
  @IsOptional() @IsArray() @IsString({ each: true }) countries?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FacebookRegionDto)
  regions?: FacebookRegionDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FacebookCityDto)
  cities?: FacebookCityDto[];

  @IsOptional()
  @IsArray()
  @IsEnum(LocationType, { each: true })
  location_types?: LocationType[];
}
