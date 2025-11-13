import { CreateOrUpdateAdChannelDto } from "../channels/dto/create-or-update-ad-channel.dto";
import { AdChannel } from "../channels/entities/ad-channel.entity";

export { AdChannelRepositoryToken } from "src/shared/tokens/di.tokens";

export interface IAdChannelRepository {
  findAllByUser(
    userId: string,
    accountId?: string,
    isActive?: boolean,
  ): Promise<AdChannel[]>;

  findByIdForUser(channelId: string, userId: string): Promise<AdChannel | null>;

  findAllForWorkflow(
    workflowId: string,
    isActive?: boolean,
  ): Promise<AdChannel[]>;

  createOrUpdate(dto: CreateOrUpdateAdChannelDto): Promise<AdChannel>;
}
