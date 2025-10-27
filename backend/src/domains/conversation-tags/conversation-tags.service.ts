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
 * 
 * Global Key Strategy:
 * - Tags có tên giống nhau ở các channel khác nhau sẽ có cùng global_key
 * - Global key được generate từ slug của tag name
 * - Dùng để filter conversations theo semantic meaning thay vì tag IDs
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
  // GLOBAL KEY GENERATION
  // ========================================================================

  /**
   * Generate slug từ tag name
   * VD: "VIP" -> "vip", "Quan trọng" -> "quan-trong"
   */
  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize("NFD") // Normalize unicode
      .replace(/[\u0300-\u036f]/g, "") // Remove diacritics
      .replace(/đ/g, "d") // Replace đ
      .replace(/[^a-z0-9\s-]/g, "") // Remove special chars
      .trim()
      .replace(/\s+/g, "-") // Replace spaces with -
      .replace(/-+/g, "-"); // Remove duplicate -
  }

  /**
   * Tìm hoặc tạo global_key cho tag name
   * Nếu đã có tag với name giống nhau -> dùng chung global_key
   * Nếu chưa có -> tạo global_key mới từ slug
   */
  private async findOrCreateGlobalKey(name: string): Promise<string> {
    const slug = this.generateSlug(name);
    
    // Tìm tag có name giống nhau (case-insensitive) để lấy global_key
    // const existingTag = await this.tagRepository.findByGlobalKey(slug);
    
    // if (existingTag) {
    //   // Đã có tag với tên tương tự -> dùng chung global_key
    //   return existingTag.globalKey;
    // }
    
    // Chưa có -> tạo global_key mới từ slug
    return slug;
  }

  // ========================================================================
  // TAG MANAGEMENT (CRUD)
  // ========================================================================

  /**
   * Lấy tất cả tags của một channel
   */
  async getTagsByChannelId(channelId: number): Promise<TagEntity[]> {
    return this.tagRepository.findByChannelId(channelId);
  }

  /**
   * Lấy tất cả tags của nhiều channels (cho group chat)
   */
  async getTagsByChannelIds(channelIds: number[]): Promise<TagEntity[]> {
    return this.tagRepository.findByChannelIds(channelIds);
  }

  /**
   * Tạo tag mới cho một channel
   * Emit socket event đến room của channel để client cập nhật
   */
  async createTag(userId: number, dto: CreateTagDto): Promise<TagEntity> {
    // Check trùng tên trong scope của channel
    const existingTag = await this.tagRepository.findByNameAndChannelId(dto.name, dto.channelId);
    if (existingTag) {
      throw new ConflictException(`Tag "${dto.name}" đã tồn tại trong channel này`);
    }

    const newTag = await this.tagRepository.create({
      name: dto.name,
      color: dto.color || "#3B82F6",
      channelId: dto.channelId,
      createdBy: userId,
    });

    // Emit socket event đến room của channel
    const roomId = `channel:${dto.channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${dto.channelId}:tag_created`,
      newTag as any,
    );

    return newTag;
  }

  /**
   * Cập nhật tag
   * Emit socket event đến room của channel để client cập nhật
   */
  async updateTag(userId: number, id: number, dto: UpdateTagDto): Promise<TagEntity> {
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new ResourceNotFoundException("Tag", id);
    }

    // Check trùng tên trong scope của channel (nếu đổi tên)
    if (dto.name && dto.name !== tag.name) {
      const existingTag = await this.tagRepository.findByNameAndChannelId(dto.name, tag.channelId);
      if (existingTag) {
        throw new ConflictException(`Tag "${dto.name}" đã tồn tại trong channel này`);
      }
    }

    await this.tagRepository.update(id, dto);
    const updated = await this.tagRepository.findById(id);
    if (!updated) {
      throw new ResourceNotFoundException("Tag", id);
    }

    // Emit socket event đến room của channel
    const roomId = `channel:${updated.channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${updated.channelId}:tag_updated`,
      updated as any,
    );

    return updated;
  }

  /**
   * Xóa tag (cascade xóa tất cả assignments)
   * Emit socket event đến room của channel để client xóa tag khỏi UI
   */
  async deleteTag(id: number): Promise<void> {
    const tag = await this.tagRepository.findById(id);
    if (!tag) {
      throw new ResourceNotFoundException("Tag", id);
    }

    const channelId = tag.channelId;
    const deleted = await this.tagRepository.delete(id);
    if (!deleted) {
      throw new ResourceNotFoundException("Tag", id);
    }

    // Emit socket event đến room của channel
    const roomId = `channel:${channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:tag_deleted`,
      { id } as any,
    );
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
