
export enum ChannelProviderEnum {
	FACEBOOK = 'FACEBOOK',
	ZALO = 'ZALO',
}

export interface Channel {
	id: number;
	name: string;
	pageId: string;
	category?: string | null;
	avatarUrl?: string | null;
	accessToken?: string | null;
	provider: ChannelProviderEnum;
	accountId: number;
	createdAt: Date;
	updatedAt: Date;
}
