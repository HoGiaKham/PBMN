import { Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import {
  AudienceNetworkPosition,
  DevicePlatform,
  DistanceUnit,
  FacebookPosition,
  Gender,
  InstagramPosition,
  LocationType,
  MessengerPosition,
  PublisherPlatform,
  ThreadsPosition, // thêm import
} from "../types";
import { TargetingAutomationDto } from "./facebook-targeting-automation.dto";

class FacebookCityDto {
  @IsString() key!: string;

  @IsOptional() @IsInt() @Min(1) radius?: number;

  @IsOptional()
  @IsEnum(DistanceUnit)
  distance_unit?: DistanceUnit;
}

class FacebookRegionDto {
  @IsString() key!: string;
}

class FacebookGeoLocationsDto {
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

export class FacebookTargetingDto {
  @IsOptional() @IsInt() @Min(18) @Max(65) age_min?: number;
  @IsOptional() @IsInt() @Min(18) @Max(65) age_max?: number;

  @IsOptional()
  @IsArray()
  genders?: Gender[];

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookGeoLocationsDto)
  geo_locations?: FacebookGeoLocationsDto;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  locales?: number[];

  @IsOptional()
  @IsArray()
  @IsEnum(PublisherPlatform, { each: true })
  publisher_platforms?: PublisherPlatform[];

  @IsOptional()
  @IsArray()
  @IsEnum(FacebookPosition, { each: true })
  facebook_positions?: FacebookPosition[];

  @IsOptional()
  @IsArray()
  @IsEnum(InstagramPosition, { each: true })
  instagram_positions?: InstagramPosition[];

  @IsOptional()
  @IsArray()
  @IsEnum(MessengerPosition, { each: true })
  messenger_positions?: MessengerPosition[];

  @IsOptional()
  @IsArray()
  @IsEnum(AudienceNetworkPosition, { each: true })
  audience_network_positions?: AudienceNetworkPosition[];

  @IsOptional()
  @IsArray()
  @IsEnum(ThreadsPosition, { each: true })
  threads_positions?: ThreadsPosition[];

  @IsOptional()
  @IsArray()
  @IsEnum(DevicePlatform, { each: true })
  device_platforms?: DevicePlatform[];

  @IsOptional() interests?: { id: string; name: string }[];
  @IsOptional() behaviors?: { id: string; name: string }[];

  @IsOptional()
  @ValidateNested()
  @Type(() => TargetingAutomationDto)
  targeting_automation?: TargetingAutomationDto;
}
