import { Inject, Injectable } from "@nestjs/common";
import { TagEntity } from "../../domain/entities/tag.entity";
import {
  ITagRepository,
  TagRepositoryToken,
} from "../../domain/repositories/tag.repository.interface";

/**
 * Use case: Lấy tất cả tags của nhiều channels (cho group chat)
 */
@Injectable()
export class GetTagsByChannelIdsUseCase {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
  ) {}

  async execute(channelIds: string[]): Promise<TagEntity[]> {
    return this.tagRepository.findByChannelIds(channelIds);
  }
}
