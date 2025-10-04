import { CreateOrUpdateAdChannelDto } from "../channels/dto/create-or-update-ad-channel.dto";
import { AdChannel } from "../channels/entities/ad-channel.entity";

export const AdChannelRepositoryToken = Symbol("IAdChannelRepository");

export interface IAdChannelRepository {
  findAllByUser(
    userId: number,
    accountId?: number,
    isActive?: boolean,
  ): Promise<AdChannel[]>;

  findByIdForUser(channelId: number, userId: number): Promise<AdChannel | null>;

  findAllForWorkflow(
    workflowId: number,
    isActive?: boolean,
  ): Promise<AdChannel[]>;

  createOrUpdate(dto: CreateOrUpdateAdChannelDto): Promise<AdChannel>;
}
