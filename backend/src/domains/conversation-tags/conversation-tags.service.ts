import { Inject, Injectable, ConflictException } from "@nestjs/common";
import { TagEntity } from "./entities/tag.entity";
import { ConversationTagPivotEntity } from "./entities/conversation-tag-pivot.entity";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import { AssignTagDto } from "./dto/assign-tag.dto";
import { ITagRepository, TagRepositoryToken } from "./repositories/tag.repository.interface";
import {
  IConversationTagPivotRepository,
  ConversationTagPivotRepositoryToken,
} from "./repositories/conversation-tag-pivot.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Service quản lý Tags và assignment vào conversations
 * Gộp tất cả logic vào 1 service duy nhất để đơn giản
 */
@Injectable()
export class ConversationTagsService {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly pivotRepository: IConversationTagPivotRepository,
  ) {}

  // ========================================================================
  // TAG MANAGEMENT (CRUD)
  // ========================================================================

  /**
   * Lấy tất cả tags
   */
  async getAllTags(): Promise<TagEntity[]> {
    return this.tagRepository.findAllTags();
  }

  /**
   * Tạo tag mới
   */
  async createTag(userId: number, dto: CreateTagDto): Promise<TagEntity> {
    const existingTag = await this.tagRepository.findByName(dto.name);
    if (existingTag) {
      throw new ConflictException(`Tag "${dto.name}" đã tồn tại`);
    }

    return this.tagRepository.create({
      name: dto.name,
      color: dto.color || "#3B82F6",
      createdBy: userId,
    });
  }

  /**
   * Cập nhật tag
   */
  async updateTag(userId: number, id: number, dto: UpdateTagDto): Promise<TagEntity> {
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new ResourceNotFoundException("Tag", id);
    }

    if (dto.name && dto.name !== tag.name) {
      const existingTag = await this.tagRepository.findByName(dto.name);
      if (existingTag) {
        throw new ConflictException(`Tag "${dto.name}" đã tồn tại`);
      }
    }

    await this.tagRepository.update(id, dto);
    const updated = await this.tagRepository.findById(id);
    if (!updated) {
      throw new ResourceNotFoundException("Tag", id);
    }
    return updated;
  }

  /**
   * Xóa tag (cascade xóa tất cả assignments)
   */
  async deleteTag(id: number): Promise<void> {
    const deleted = await this.tagRepository.delete(id);
    if (!deleted) {
      throw new ResourceNotFoundException("Tag", id);
    }
  }

  // ========================================================================
  // TAG ASSIGNMENT
  // ========================================================================

  /**
   * Lấy tags của một conversation
   */
  async getConversationTags(conversationId: number): Promise<TagEntity[]> {
    const pivots = await this.pivotRepository.findByConversationId(conversationId);
    return pivots.map((pivot) => pivot.tag);
  }

  /**
   * Gắn tag vào conversation
   */
  async assignTag(userId: number, dto: AssignTagDto): Promise<TagEntity> {
    // Kiểm tra tag tồn tại
    const tag = await this.tagRepository.findById(dto.tagId);
    if (!tag) {
      throw new ResourceNotFoundException("Tag", dto.tagId);
    }

    // Kiểm tra đã gắn chưa
    const existing = await this.pivotRepository.findByConversationIdAndTagId(
      dto.conversationId,
      dto.tagId,
    );
    if (existing) {
      throw new ConflictException("Tag đã được gắn vào conversation này");
    }

    // Gắn tag
    await this.pivotRepository.create({
      conversationId: dto.conversationId,
      tagId: dto.tagId,
      assignedBy: userId,
    });

    return tag;
  }

  /**
   * Gỡ tag khỏi conversation
   */
  async unassignTag(conversationId: number, tagId: number): Promise<void> {
    const deleted = await this.pivotRepository.deleteByConversationIdAndTagId(
      conversationId,
      tagId,
    );
    if (!deleted) {
      throw new ResourceNotFoundException("Tag assignment không tồn tại");
    }
  }
}
