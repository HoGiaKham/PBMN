import { User } from "@/features/user/types";
import { AccountChannel } from "./account-channel";

export enum ChannelProviderEnum {
	FACEBOOK = 'facebook',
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


