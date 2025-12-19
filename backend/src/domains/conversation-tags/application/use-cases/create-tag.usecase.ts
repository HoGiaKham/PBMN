import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { TagEntity } from "../../domain/entities/tag.entity";
import { CreateTagDto } from "../dto/create-tag.dto";
import {
  ITagRepository,
  TagRepositoryToken,
} from "../../domain/repositories/tag.repository.interface";
import { TagSlugService } from "../services/tag-slug.service";

/**
 * Use case: Tạo tag mới cho một channel
 */
@Injectable()
export class CreateTagUseCase {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
    private readonly tagSlugService: TagSlugService,
  ) {}

  async execute(userId: string, dto: CreateTagDto): Promise<TagEntity> {
    // Check trùng tên trong scope của channel
    const existingTag = await this.tagRepository.findByNameAndChannelId(
      dto.name,
      dto.channelId,
    );
    if (existingTag) {
      throw new ConflictException(
        `Tag "${dto.name}" đã tồn tại trong trang này`,
      );
    }

    const globalKey = await this.tagSlugService.findOrCreateGlobalKey(dto.name);

    const newTag = await this.tagRepository.create({
      name: dto.name,
      color: dto.color || "#3B82F6",
      channelId: dto.channelId,
      createdBy: userId,
      globalKey,
    });

    return newTag;
  }
}
