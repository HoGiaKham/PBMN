import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { CreateQuickReplyTemplateDto } from "../../application/dto/create-quick-reply-template.dto";
import { UpdateQuickReplyTemplateDto } from "../../application/dto/update-quick-reply-template.dto";
import { CreateTopicDto } from "../../application/dto/create-topic.dto";
import { UpdateTopicDto } from "../../application/dto/update-topic.dto";
import { SyncTemplatesDto } from "../../application/dto/sync-templates.dto";
import { QuickReplyTemplateEntity } from "../../domain/entities/quick-reply-template.entity";
import { QuickReplyTemplateTopicEntity } from "../../domain/entities/quick-reply-template-topic.entity";
import { GetTopicsByChannelIdUseCase } from "../../application/use-cases/topics/get-topics-by-channel-id.usecase";
import { GetTopicsByChannelIdsUseCase } from "../../application/use-cases/topics/get-topics-by-channel-ids.usecase";
import { CreateTopicUseCase } from "../../application/use-cases/topics/create-topic.usecase";
import { UpdateTopicUseCase } from "../../application/use-cases/topics/update-topic.usecase";
import { DeleteTopicUseCase } from "../../application/use-cases/topics/delete-topic.usecase";
import { CreateTemplateUseCase } from "../../application/use-cases/templates/create-template.usecase";
import { FindTemplateByIdUseCase } from "../../application/use-cases/templates/find-template-by-id.usecase";
import { FindTemplatesByChannelIdUseCase } from "../../application/use-cases/templates/find-templates-by-channel-id.usecase";
import { FindTemplatesByChannelIdsUseCase } from "../../application/use-cases/templates/find-templates-by-channel-ids.usecase";
import { UpdateTemplateUseCase } from "../../application/use-cases/templates/update-template.usecase";
import { DeleteTemplateUseCase } from "../../application/use-cases/templates/delete-template.usecase";
import { SyncTemplatesUseCase } from "../../application/use-cases/sync/sync-templates.usecase";

/**
 * Controller quản lý Quick Reply Templates và Topics
 * Cung cấp các API CRUD cho templates tin nhắn nhanh và topics theo channel
 */
@UseGuards(JwtAuthGuard)
@Controller("quick-reply-templates")
export class QuickReplyTemplateController {
  constructor(
    private readonly getTopicsByChannelIdUseCase: GetTopicsByChannelIdUseCase,
    private readonly getTopicsByChannelIdsUseCase: GetTopicsByChannelIdsUseCase,
    private readonly createTopicUseCase: CreateTopicUseCase,
    private readonly updateTopicUseCase: UpdateTopicUseCase,
    private readonly deleteTopicUseCase: DeleteTopicUseCase,
    private readonly createTemplateUseCase: CreateTemplateUseCase,
    private readonly findTemplateByIdUseCase: FindTemplateByIdUseCase,
    private readonly findTemplatesByChannelIdUseCase: FindTemplatesByChannelIdUseCase,
    private readonly findTemplatesByChannelIdsUseCase: FindTemplatesByChannelIdsUseCase,
    private readonly updateTemplateUseCase: UpdateTemplateUseCase,
    private readonly deleteTemplateUseCase: DeleteTemplateUseCase,
    private readonly syncTemplatesUseCase: SyncTemplatesUseCase,
  ) {}

  // ========================================================================
  // TOPIC MANAGEMENT
  // ========================================================================

  /**
   * Lấy danh sách topics theo channel
   * 
   * @route GET /quick-reply-templates/topics
   * @query channelId - ID của channel (single channel)
   * @query channelIds - Danh sách channel IDs, phân cách bằng dấu phẩy (multiple channels)
   * @returns Danh sách topics của channel(s)
   * 
   * @example
   * GET /quick-reply-templates/topics?channelId=uuid-123
   * GET /quick-reply-templates/topics?channelIds=uuid-1,uuid-2,uuid-3
   */
  @Get("topics")
  async getTopics(
    @Query("channelId") channelId?: string,
    @Query("channelIds") channelIds?: string,
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    if (channelIds) {
      const ids = channelIds
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0);
      if (ids.length === 0) {
        return [];
      }
      return this.getTopicsByChannelIdsUseCase.execute(ids);
    }

    if (channelId) {
      return this.getTopicsByChannelIdUseCase.execute(channelId);
    }

    return [];
  }

  /**
   * Tạo topic mới cho channel
   * 
   * @route POST /quick-reply-templates/topics
   * @body CreateTopicDto - Thông tin topic cần tạo (name, color, channelId)
   * @returns Topic vừa được tạo
   * 
   * @example
   * POST /quick-reply-templates/topics
   * Body: { "name": "Chào hỏi", "color": "#3B82F6", "channelId": "uuid-123" }
   */
  @Post("topics")
  async createTopic(
    @CurrentUserId() userId: string,
    @Body() dto: CreateTopicDto,
  ): Promise<QuickReplyTemplateTopicEntity> {
    return this.createTopicUseCase.execute(userId, dto);
  }

  /**
   * Cập nhật thông tin topic
   * 
   * @route PUT /quick-reply-templates/topics/:id
   * @param id - ID của topic cần cập nhật
   * @body UpdateTopicDto - Thông tin topic cần cập nhật (name, color)
   * @returns Topic đã được cập nhật
   * 
   * @example
   * PUT /quick-reply-templates/topics/uuid-123
   * Body: { "name": "Tư vấn sản phẩm", "color": "#10B981" }
   */
  @Put("topics/:id")
  async updateTopic(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateTopicDto,
  ): Promise<QuickReplyTemplateTopicEntity> {
    return this.updateTopicUseCase.execute(userId, id, dto);
  }

  /**
   * Xóa topic
   * 
   * @route DELETE /quick-reply-templates/topics/:id
   * @param id - ID của topic cần xóa
   * @returns Kết quả xóa (success: boolean)
   * 
   * @note Templates thuộc topic này sẽ được set topicId = null (SET NULL)
   * 
   * @example
   * DELETE /quick-reply-templates/topics/uuid-123
   */
  @Delete("topics/:id")
  async deleteTopic(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.deleteTopicUseCase.execute(id);
    return { success: true };
  }

  // ========================================================================
  // TEMPLATE MANAGEMENT
  // ========================================================================

  /**
   * Tạo template tin nhắn nhanh mới
   * 
   * @route POST /quick-reply-templates
   * @body CreateQuickReplyTemplateDto - Thông tin template và messages
   * @returns Template vừa được tạo (bao gồm messages)
   * 
   * @example
   * POST /quick-reply-templates
   * Body: {
   *   "channelId": "uuid-123",
   *   "topicId": "uuid-456",
   *   "isActive": true,
   *   "order": 1,
   *   "messages": [
   *     { "text": "Xin chào!", "order": 0 },
   *     { "text": "Cảm ơn bạn đã liên hệ", "order": 1 }
   *   ]
   * }
   */
  @Post()
  async create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateQuickReplyTemplateDto,
  ): Promise<QuickReplyTemplateEntity> {
    return this.createTemplateUseCase.execute(userId, dto);
  }

  /**
   * Lấy danh sách templates theo channel
   * 
   * @route GET /quick-reply-templates
   * @query channelId - ID của channel (single channel)
   * @query channelIds - Danh sách channel IDs, phân cách bằng dấu phẩy (multiple channels - dùng cho group chat)
   * @returns Danh sách templates của channel(s) (chỉ trả về templates đang active)
   * 
   * @example
   * GET /quick-reply-templates?channelId=uuid-123
   * GET /quick-reply-templates?channelIds=uuid-1,uuid-2,uuid-3
   */
  @Get()
  async findTemplates(
    @Query("channelId") channelId?: string,
    @Query("channelIds") channelIds?: string,
  ): Promise<QuickReplyTemplateEntity[]> {
    if (channelIds) {
      const ids = channelIds
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0);
      if (ids.length === 0) {
        return [];
      }
      return this.findTemplatesByChannelIdsUseCase.execute(ids);
    }

    if (channelId) {
      return this.findTemplatesByChannelIdUseCase.execute(channelId);
    }

    return [];
  }

  /**
   * Lấy thông tin chi tiết template theo ID
   * 
   * @route GET /quick-reply-templates/:id
   * @param id - ID của template
   * @returns Template với đầy đủ thông tin (bao gồm messages, topic, creator, updater)
   * 
   * @example
   * GET /quick-reply-templates/uuid-123
   */
  @Get(":id")
  async findById(@Param("id") id: string): Promise<QuickReplyTemplateEntity> {
    return this.findTemplateByIdUseCase.execute(id);
  }

  /**
   * Cập nhật thông tin template
   * 
   * @route PUT /quick-reply-templates/:id
   * @param id - ID của template cần cập nhật
   * @body UpdateQuickReplyTemplateDto - Thông tin template cần cập nhật
   * @returns Template đã được cập nhật (bao gồm messages mới nếu có)
   * 
   * @note Nếu cập nhật messages, tất cả messages cũ sẽ bị xóa và thay thế bằng messages mới
   * 
   * @example
   * PUT /quick-reply-templates/uuid-123
   * Body: {
   *   "topicId": "uuid-456",
   *   "isActive": false,
   *   "order": 2,
   *   "messages": [
   *     { "text": "Tin nhắn mới", "order": 0 }
   *   ]
   * }
   */
  @Put(":id")
  async update(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateQuickReplyTemplateDto,
  ): Promise<QuickReplyTemplateEntity> {
    return this.updateTemplateUseCase.execute(userId, id, dto);
  }

  /**
   * Xóa template
   * 
   * @route DELETE /quick-reply-templates/:id
   * @param id - ID của template cần xóa
   * @returns Kết quả xóa (success: boolean)
   * 
   * @note Tất cả messages thuộc template này cũng sẽ bị xóa (CASCADE)
   * 
   * @example
   * DELETE /quick-reply-templates/uuid-123
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.deleteTemplateUseCase.execute(id);
    return { success: true };
  }

  // ========================================================================
  // TEMPLATE SYNCHRONIZATION
  // ========================================================================

  /**
   * Đồng bộ templates từ channel nguồn sang các channel đích
   * 
   * @route POST /quick-reply-templates/sync
   * @body SyncTemplatesDto - Thông tin đồng bộ
   * @returns Kết quả đồng bộ với thống kê chi tiết
   * 
   * @description
   * - Copy templates (bao gồm messages) từ source channel sang destination channels
   * - Nếu template có topic: tự động tìm hoặc tạo topic cùng tên trong destination channel
   * - Nếu syncExact = true: xóa tất cả templates hiện có trong destination trước khi copy
   * - AttachmentId sẽ bị xóa khi copy (vì attachmentId là của Facebook page cụ thể)
   * 
   * @example
   * POST /quick-reply-templates/sync
   * Body: {
   *   "sourceChannelId": "uuid-source",
   *   "templateIds": ["uuid-template-1", "uuid-template-2"],
   *   "destinationChannelIds": ["uuid-dest-1", "uuid-dest-2"],
   *   "replaceExisting": false,
   *   "syncExact": false
   * }
   * 
   * Response: {
   *   "success": true,
   *   "summary": {
   *     "sourceChannel": "uuid-source",
   *     "destinationChannels": ["uuid-dest-1", "uuid-dest-2"],
   *     "totalTemplatesProcessed": 2,
   *     "created": 4,
   *     "topicsCreated": 1
   *   },
   *   "details": [
   *     { "channelId": "uuid-dest-1", "created": 2, "topicsCreated": 1 },
   *     { "channelId": "uuid-dest-2", "created": 2, "topicsCreated": 0 }
   *   ]
   * }
   */
  @Post("sync")
  async syncTemplates(
    @CurrentUserId() userId: string,
    @Body() dto: SyncTemplatesDto,
  ): Promise<{
    success: boolean;
    summary: {
      sourceChannel: string;
      destinationChannels: string[];
      totalTemplatesProcessed: number;
      created: number;
      topicsCreated: number;
    };
    details: Array<{
      channelId: string;
      created: number;
      topicsCreated: number;
    }>;
  }> {
    return this.syncTemplatesUseCase.execute(userId, dto);
  }
}

