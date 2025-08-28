import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from "class-validator";
import {
  ChannelProvider,
  ChannelProviderEnum,
} from "../types/channel-provider.type";

export class CreateOrUpdateChannelDto {
  @IsNotEmpty()
  @IsNumber()
  userId: number;

  @IsNotEmpty()
  @IsString()
  providerId: string; // 🔄 was: pageId

  @IsNotEmpty()
  @IsString()
  providerName: string; // 🔄 was: name

  @IsOptional()
  @IsString()
  providerPicture?: string;

  @IsOptional()
  @IsString()
  providerCategory?: string;

  @IsOptional()
  @IsString()
  accessToken?: string;

  @IsNotEmpty()
  @IsEnum(ChannelProviderEnum)
  provider: ChannelProvider;

  @IsNotEmpty()
  @IsString()
  accountId: number;
}
