import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { ChannelProviderEnum } from '../types/channel-provider.type';

export class CreateOrUpdateChannelDto {
	@IsNotEmpty()
	@IsNumber()
	userId: number;

	@IsNotEmpty()
	@IsString()
	pageId: string;

	@IsNotEmpty()
	@IsString()
	name: string;

	@IsOptional()
	@IsString()
	pictureUrl?: string;

	@IsOptional()
	@IsString()
	category?: string;

	@IsOptional()
	@IsString()
	accessToken?: string;

	@IsNotEmpty()
	@IsEnum(ChannelProviderEnum)
	provider: ChannelProviderEnum;

	@IsNotEmpty()
	@IsString()
	accountId: number;
}
