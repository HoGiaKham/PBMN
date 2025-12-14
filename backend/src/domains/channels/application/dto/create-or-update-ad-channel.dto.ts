import { IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import {
  AdChannelProvider,
  AdChannelProviderEnum,
} from "../../types/ad-channel-provider.type";

export class CreateOrUpdateAdChannelDto {
  @IsNotEmpty()
  @IsString()
  userId: string;

  @IsNotEmpty()
  @IsString()
  accountId: string;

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
