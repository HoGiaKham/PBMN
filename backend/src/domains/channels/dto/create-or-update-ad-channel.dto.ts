import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";
import {
  AdChannelProvider,
  AdChannelProviderEnum,
} from "../types/ad-channel-provider.type";

export class CreateOrUpdateAdChannelDto {
  @IsNotEmpty()
  @IsNumber()
  userId: number;

  @IsNotEmpty()
  @IsString()
  accountId: number;

  @IsNotEmpty()
  @IsString()
  adProviderId: string;

  @IsNotEmpty()
  @IsString()
  adProviderName: string;

  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsNotEmpty()
  @IsEnum(AdChannelProviderEnum)
  provider: AdChannelProvider;
}
