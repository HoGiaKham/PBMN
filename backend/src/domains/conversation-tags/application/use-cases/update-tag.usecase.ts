import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { TagEntity } from "../../domain/entities/tag.entity";
import { UpdateTagDto } from "../dto/update-tag.dto";
import {
  ITagRepository,
  TagRepositoryToken,
} from "../../domain/repositories/tag.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Use case: Cập nhật tag
 */
@Injectable()
export class UpdateTagUseCase {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
  ) {}

  async execute(
    userId: string,
    id: string,
    dto: UpdateTagDto,
  ): Promise<TagEntity> {
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new ResourceNotFoundException("Tag", id);
    }

    // Check trùng tên trong scope của channel (nếu đổi tên)
    if (dto.name && dto.name !== tag.name) {
      const existingTag = await this.tagRepository.findByNameAndChannelId(
        dto.name,
        tag.channelId,
      );
      if (existingTag) {
        throw new ConflictException(
          `Tag "${dto.name}" đã tồn tại trong channel này`,
        );
      }
    }

    await this.tagRepository.update(id, dto);
    const updated = await this.tagRepository.findById(id);
    if (!updated) {
      throw new ResourceNotFoundException("Tag", id);
    }

    return updated;
  }
}
