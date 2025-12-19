import { Inject, Injectable } from "@nestjs/common";
import { TagEntity } from "../../domain/entities/tag.entity";
import {
  ITagRepository,
  TagRepositoryToken,
} from "../../domain/repositories/tag.repository.interface";

/**
 * Use case: Lấy tất cả tags của một channel
 */
@Injectable()
export class GetTagsByChannelIdUseCase {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
  ) {}

  async execute(channelId: string): Promise<TagEntity[]> {
    return this.tagRepository.findByChannelId(channelId);
  }
}
