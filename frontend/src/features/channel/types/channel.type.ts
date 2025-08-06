import { User } from "@/features/user/types";
import { AccountChannel } from "./account-channel.type";

export enum ChannelProviderEnum {
	FACEBOOK = 'facebook',
	GOOGLE = 'google',
	ZALO = 'zalo',
}

export interface Channel {
	id: number;
	accountId: number;
	userId: number;
	user?: User;
	providerId: string;
	providerName: string;
	providerCategory?: string;
	providerPicture?: string;
	provider: ChannelProviderEnum;
	accountChannels?: AccountChannel[];
	createdAt: Date;
	updatedAt: Date;
}


