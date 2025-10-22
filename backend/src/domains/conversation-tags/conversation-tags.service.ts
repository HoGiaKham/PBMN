import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ResourceNotFoundException } from "src/common/exceptions";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { FacebookConversationEntity } from "src/domains/facebook-domain/facebook-conversations/entities/facebook-conversation.entity";
import { AssignTagDto } from "./dto/assign-tag.dto";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import { TagEntity } from "./entities/tag.entity";
import {
  ConversationTagPivotRepositoryToken,
  IConversationTagPivotRepository,
} from "./repositories/conversation-tag-pivot.repository.interface";
import { ITagRepository, TagRepositoryToken } from "./repositories/tag.repository.interface";

/**
 * Service quản lý Tags và assignment vào conversations
 * Gộp tất cả logic vào 1 service duy nhất để đơn giản
 * Emit socket events khi có thay đổi để client cập nhật realtime
 */
@Injectable()
export class ConversationTagsService {
  constructor(
    @Inject(TagRepositoryToken)
    private readonly tagRepository: ITagRepository,
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly pivotRepository: IConversationTagPivotRepository,
    private readonly notificationGateway: NotificationGateway,
    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
  ) { }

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
   * Emit socket event để client cập nhật danh sách tags
   */
  async createTag(userId: number, dto: CreateTagDto): Promise<TagEntity> {
    const existingTag = await this.tagRepository.findByName(dto.name);
    if (existingTag) {
      throw new ConflictException(`Tag "${dto.name}" đã tồn tại`);
    }

    const newTag = await this.tagRepository.create({
      name: dto.name,
      color: dto.color || "#3B82F6",
      createdBy: userId,
    });

    // Broadcast tag mới đến tất cả clients
    this.notificationGateway.server.emit("tag:created", newTag);

    return newTag;
  }

  /**
   * Cập nhật tag
   * Emit socket event để client cập nhật tag đã thay đổi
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

    // Broadcast tag đã cập nhật đến tất cả clients
    this.notificationGateway.server.emit("tag:updated", updated);

    return updated;
  }

  /**
   * Xóa tag (cascade xóa tất cả assignments)
   * Emit socket event để client xóa tag khỏi UI
   */
  async deleteTag(id: number): Promise<void> {
    const deleted = await this.tagRepository.delete(id);
    if (!deleted) {
      throw new ResourceNotFoundException("Tag", id);
    }

    // Broadcast tag đã xóa đến tất cả clients
    this.notificationGateway.server.emit("tag:deleted", { id });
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
   * Emit socket event đến room của channel để client cập nhật realtime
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

    // Lấy conversation để biết channelId
    const conversation = await this.conversationRepo.findOne({
      where: { id: dto.conversationId },
    });
    if (!conversation) {
      throw new ResourceNotFoundException("Conversation", dto.conversationId);
    }

    // Gắn tag
    await this.pivotRepository.create({
      conversationId: dto.conversationId,
      tagId: dto.tagId,
      assignedBy: userId,
    });

    // Emit socket event đến room của channel
    const roomId = `channel:${conversation.channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${conversation.channelId}:tag_assigned`,
      {
        conversationId: dto.conversationId,
        tag: tag,
      } as any,
    );

    return tag;
  }

  /**
   * Gỡ tag khỏi conversation
   * Emit socket event đến room của channel để client cập nhật realtime
   */
  async unassignTag(conversationId: number, tagId: number): Promise<void> {
    // Lấy conversation để biết channelId (trước khi xóa)
    const conversation = await this.conversationRepo.findOne({
      where: { id: conversationId },
    });
    if (!conversation) {
      throw new ResourceNotFoundException("Conversation", conversationId);
    }

    const deleted = await this.pivotRepository.deleteByConversationIdAndTagId(
      conversationId,
      tagId,
    );
    if (!deleted) {
      throw new ResourceNotFoundException("Tag assignment không tồn tại");
    }

    // Emit socket event đến room của channel
    const roomId = `channel:${conversation.channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${conversation.channelId}:tag_unassigned`,
      {
        conversationId: conversationId,
        tagId: tagId,
      } as any,
    );
  }
}
