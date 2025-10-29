import { BadRequestException, ConflictException, Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ResourceNotFoundException } from "src/common/exceptions";
import { FacebookConversationEntity } from "src/domains/facebook-domain/facebook-conversations/entities/facebook-conversation.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { Repository } from "typeorm";
import { AssignTagDto } from "./dto/assign-tag.dto";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import { SyncTagsDto } from "./dto/sync-tags.dto";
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
      throw new ConflictException(`Tag "${dto.name}" đã tồn tại trong trang này`);
    }
    const globalKey = await this.findOrCreateGlobalKey(dto.name);

    const newTag = await this.tagRepository.create({
      name: dto.name,
      color: dto.color || "#3B82F6",
      channelId: dto.channelId,
      createdBy: userId,
      globalKey,
    });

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

  // ========================================================================
  // TAG SYNCHRONIZATION
  // ========================================================================

  /**
   * Đồng bộ tags từ channel nguồn sang các channel đích
   * 
   * Logic:
   * 1. Validate source channel và tags tồn tại
   * 2. Validate destination channels khác source
   * 3. Với mỗi destination channel:
   *    - Lấy danh sách tags hiện có
   *    - Với mỗi tag từ source:
   *      + Nếu đã tồn tại tag cùng name:
   *        * replaceExisting = true: Update color và properties
   *        * replaceExisting = false: Skip
   *      + Nếu chưa tồn tại: Tạo mới với cùng globalKey
   * 4. Return thống kê kết quả
   */
  async syncTags(userId: number, dto: SyncTagsDto): Promise<{
    success: boolean;
    summary: {
      sourceChannel: number;
      destinationChannels: number[];
      totalTagsProcessed: number;
      created: number;
      updated: number;
      skipped: number;
    };
    details: Array<{
      channelId: number;
      created: number;
      updated: number;
      skipped: number;
      tags: Array<{
        name: string;
        action: "created" | "updated" | "skipped";
      }>;
    }>;
  }> {
    // Validate source channel và tags
    const sourceTags = await this.tagRepository.findByIds(dto.tagIds);
    if (sourceTags.length === 0) {
      throw new BadRequestException("Không tìm thấy tags nào để đồng bộ");
    }

    // Validate tất cả tags thuộc về source channel
    const invalidTags = sourceTags.filter((tag) => tag.channelId !== dto.sourceChannelId);
    if (invalidTags.length > 0) {
      throw new BadRequestException(
        `Các tags sau không thuộc về source channel: ${invalidTags.map((t) => t.name).join(", ")}`,
      );
    }

    // Validate destination channels khác source
    if (dto.destinationChannelIds.includes(dto.sourceChannelId)) {
      throw new BadRequestException("Destination channels không được chứa source channel");
    }

    // Lấy tất cả tags hiện có của tất cả destination channels trong 1 query
    const allDestinationTags = await this.tagRepository.findByChannelIds(dto.destinationChannelIds);
    
    // Group tags theo channelId để dễ xử lý
    const tagsByChannel = new Map<number, Map<string, TagEntity>>();
    for (const tag of allDestinationTags) {
      if (!tagsByChannel.has(tag.channelId)) {
        tagsByChannel.set(tag.channelId, new Map());
      }
      tagsByChannel.get(tag.channelId)!.set(tag.name.toLowerCase(), tag);
    }

    // Khởi tạo counters
    let totalCreated = 0;
    let totalUpdated = 0;
    let totalSkipped = 0;
    const details: Array<{
      channelId: number;
      created: number;
      updated: number;
      skipped: number;
      tags: Array<{
        name: string;
        action: "created" | "updated" | "skipped";
      }>;
    }> = [];

    // Chuẩn bị bulk operations
    const tagsToCreate: Array<Partial<TagEntity>> = [];
    const tagsToUpdate: Array<{ id: number; data: Partial<TagEntity> }> = [];
    const tagsToDelete: number[] = [];

    // Process từng destination channel
    for (const destChannelId of dto.destinationChannelIds) {
      const channelResult = {
        channelId: destChannelId,
        created: 0,
        updated: 0,
        skipped: 0,
        tags: [] as Array<{
          name: string;
          action: "created" | "updated" | "skipped";
        }>,
      };

      const existingTagsMap = tagsByChannel.get(destChannelId) || new Map();

      // Nếu syncExact = true, xóa tất cả tags không có trong source
      if (dto.syncExact) {
        const sourceTagNames = new Set(sourceTags.map(t => t.name.toLowerCase()));
        
        existingTagsMap.forEach((existingTag) => {
          if (!sourceTagNames.has(existingTag.name.toLowerCase())) {
            tagsToDelete.push(existingTag.id);
          }
        });
      }

      // Process từng source tag
      for (const sourceTag of sourceTags) {
        const existingTag = existingTagsMap.get(sourceTag.name.toLowerCase());

        if (existingTag) {
          // Tag đã tồn tại
          if (dto.replaceExisting || dto.syncExact) {
            // Chuẩn bị update
            tagsToUpdate.push({
              id: existingTag.id,
              data: {
                color: sourceTag.color,
                globalKey: sourceTag.globalKey,
              },
            });
            channelResult.updated++;
            totalUpdated++;
            channelResult.tags.push({
              name: sourceTag.name,
              action: "updated",
            });
          } else {
            // Skip tag này
            channelResult.skipped++;
            totalSkipped++;
            channelResult.tags.push({
              name: sourceTag.name,
              action: "skipped",
            });
          }
        } else {
          // Tag chưa tồn tại -> Chuẩn bị tạo mới
          tagsToCreate.push({
            name: sourceTag.name,
            color: sourceTag.color,
            channelId: destChannelId,
            globalKey: sourceTag.globalKey,
            createdBy: userId,
          });
          channelResult.created++;
          totalCreated++;
          channelResult.tags.push({
            name: sourceTag.name,
            action: "created",
          });
        }
      }

      details.push(channelResult);
    }

    // Bulk delete (nếu syncExact)
    if (tagsToDelete.length > 0) {
      await this.tagRepository.bulkDelete(tagsToDelete);
    }

    // Bulk create và update
    if (tagsToCreate.length > 0) {
      await this.tagRepository.bulkCreate(tagsToCreate);
    }

    if (tagsToUpdate.length > 0) {
      await this.tagRepository.bulkUpdate(tagsToUpdate);
    }

    return {
      success: true,
      summary: {
        sourceChannel: dto.sourceChannelId,
        destinationChannels: dto.destinationChannelIds,
        totalTagsProcessed: sourceTags.length,
        created: totalCreated,
        updated: totalUpdated,
        skipped: totalSkipped,
      },
      details,
    };
  }
}
