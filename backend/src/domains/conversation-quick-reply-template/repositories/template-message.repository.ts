import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { BaseRepository } from "src/common/base/base.repository";
import { Repository } from "typeorm";
import { TemplateMessageEntity } from "../entities/template-message.entity";

/**
 * Repository cho TemplateMessageEntity
 */
@Injectable()
export class TemplateMessageRepository extends BaseRepository<TemplateMessageEntity> {
  constructor(
    @InjectRepository(TemplateMessageEntity)
    protected readonly repository: Repository<TemplateMessageEntity>,
  ) {
    super(repository);
  }

  /**
   * Lấy tất cả messages của một template
   */
  async findByTemplateId(templateId: string): Promise<TemplateMessageEntity[]> {
    return this.repository.find({
      where: { templateId },
      order: { order: "ASC" },
    });
  }

  /**
   * Xóa tất cả messages của một template
   */
  async deleteByTemplateId(templateId: string): Promise<void> {
    await this.repository.delete({ templateId });
  }
}
