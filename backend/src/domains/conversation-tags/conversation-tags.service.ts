import { Inject, Injectable } from "@nestjs/common";
import { ConversationTagEntity } from "./entities/conversation-tag.entity";
import { CreateConversationTagDto } from "./dto/create-conversation-tag.dto";
import { UpdateConversationTagDto } from "./dto/update-conversation-tag.dto";
import {
  IConversationTagRepository,
  ConversationTagRepositoryToken,
} from "./repositories/conversation-tag.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Service quản lý tags cho conversations
 * 
 * Kiến trúc: Controller → Service → Repository
 * - Service chỉ chứa business logic
 * - Repository xử lý data access
 * - Không phụ thuộc trực tiếp vào TypeORM
 */
@Injectable()
export class ConversationTagsService {
  constructor(
    @Inject(ConversationTagRepositoryToken)
    private readonly tagRepository: IConversationTagRepository,
  ) {}

  /**
   * Lấy tất cả tags của một conversation
   */
  async getTagsByConversationId(conversationId: number): Promise<ConversationTagEntity[]> {
    return this.tagRepository.findByConversationId(conversationId);
  }

  /**
   * Lấy một tag theo ID
   */
  async getTagById(id: number): Promise<ConversationTagEntity> {
    const tag = await this.tagRepository.findById(id);
    
    if (!tag) {
      throw new ResourceNotFoundException("Tag", id);
    }

    return tag;
  }

  /**
   * Tạo tag mới cho conversation
   * Sử dụng upsert để tránh duplicate (conversationId + tagName unique)
   */
  async createTag(userId: number, dto: CreateConversationTagDto): Promise<ConversationTagEntity> {
    // Upsert tag
    await this.tagRepository.upsert(
      {
        conversationId: dto.conversationId,
        tagName: dto.tagName,
        color: dto.color,
        createdBy: userId,
      },
      ["conversationId", "tagName"],
    );

    // Lấy lại tag đã tạo/update
    const tag = await this.tagRepository.findByConversationIdAndName(
      dto.conversationId,
      dto.tagName,
    );

    if (!tag) {
      throw new ResourceNotFoundException("Tag");
    }

    return tag;
  }

  /**
   * Cập nhật tag
   */
  async updateTag(userId: number, id: number, dto: UpdateConversationTagDto): Promise<ConversationTagEntity> {
    // Kiểm tra tag tồn tại
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new ResourceNotFoundException("Tag", id);
    }

    // Cập nhật
    await this.tagRepository.update(id, dto);

    // Return tag đã update
    const updatedTag = await this.tagRepository.findById(id);
    if (!updatedTag) {
      throw new ResourceNotFoundException("Tag", id);
    }

    return updatedTag;
  }

  /**
   * Xóa tag
   */
  async deleteTag(id: number): Promise<void> {
    const deleted = await this.tagRepository.delete(id);

    if (!deleted) {
      throw new ResourceNotFoundException("Tag", id);
    }
  }

  /**
   * Xóa tất cả tags của một conversation
   */
  async deleteTagsByConversationId(conversationId: number): Promise<number> {
    return this.tagRepository.deleteByConversationId(conversationId);
  }
}

