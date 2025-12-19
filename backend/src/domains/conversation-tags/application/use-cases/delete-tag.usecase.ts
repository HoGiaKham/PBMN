import { Inject, Injectable } from "@nestjs/common";
import {
  ITagRepository,
  TagRepositoryToken,
} from "../../domain/repositories/tag.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Use case: Xóa tag (cascade xóa tất cả assignments)
 */
@Injectable()
export class DeleteTagUseCase {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new ResourceNotFoundException("Tag", id);
    }

    const deleted = await this.tagRepository.delete(id);
    if (!deleted) {
      throw new ResourceNotFoundException("Tag", id);
    }
  }
}
