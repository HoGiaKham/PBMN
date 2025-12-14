import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";

export type AllowedChannelDto = {
  channel: Channel;
  accountChannel: Pick<
    AccountChannel,
    | "id"
    | "isActive"
    | "tasks"
    | "businessId"
    | "businessName"
    | "accessToken"
    | "createdAt"
    | "updatedAt"
  >;
};
