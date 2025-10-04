import {
  AdChannelRepositoryToken,
  IAdChannelRepository,
} from "./ad-channel.repository.interface";
import { AccountAdChannelTypeOrmRepository } from "./account-ad-channel.typeorm.repository";
import { AdChannelTypeOrmRepository } from "./ad-channel.typeorm.repository";
import {
  AccountAdChannelRepositoryToken,
  IAccountAdChannelRepository,
} from "./account-ad-channel.repository";

export const ChannelRepositoryProviders = [
  {
    provide: AdChannelRepositoryToken,
    useClass: AdChannelTypeOrmRepository,
  },
  {
    provide: AccountAdChannelRepositoryToken,
    useClass: AccountAdChannelTypeOrmRepository,
  },
];

export {
  AccountAdChannelTypeOrmRepository,
  AdChannelTypeOrmRepository,
  IAccountAdChannelRepository,
  IAdChannelRepository,
};
