import { Type } from "class-transformer";
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from "class-validator";
import {
  AudienceNetworkPosition,
  DevicePlatform,
  FacebookPosition,
  Gender,
  InstagramPosition,
  MessengerPosition,
  PublisherPlatform,
  ThreadsPosition,
} from "../types";
import { TargetingAutomationDto } from "./facebook-targeting-automation.dto";
import { FacebookGeoLocationDto } from "./facebook-geo-location.dto";

export class FacebookTargetingDto {
  @IsOptional() @IsInt() @Min(18) @Max(65) age_min?: number;
  @IsOptional() @IsInt() @Min(18) @Max(65) age_max?: number;

  @IsOptional()
  @IsArray()
  genders?: Gender[];

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookGeoLocationDto)
  geo_locations?: FacebookGeoLocationDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => FacebookGeoLocationDto)
  excluded_geo_locations?: FacebookGeoLocationDto;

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
