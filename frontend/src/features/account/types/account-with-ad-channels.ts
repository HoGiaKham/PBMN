import { AdChannel } from '@/features/channel/types';
import { AccountAdChannel } from '@/features/channel/types/account-ad-channel.type';
import { Account } from './account';

export interface AccountWithAdChannels extends Account {
	accountAdChannels: (AccountAdChannel & {
		adChannel: AdChannel;
	})[];
}
