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
import { QuickReplyTemplateService } from "./quick-reply-template.service";
import { CreateQuickReplyTemplateDto } from "./dto/create-quick-reply-template.dto";
import { UpdateQuickReplyTemplateDto } from "./dto/update-quick-reply-template.dto";
import { CreateTopicDto } from "./dto/create-topic.dto";
import { UpdateTopicDto } from "./dto/update-topic.dto";
import { SyncTemplatesDto } from "./dto/sync-templates.dto";
import { QuickReplyTemplateEntity } from "./entities/quick-reply-template.entity";
import { QuickReplyTemplateTopicEntity } from "./entities/quick-reply-template-topic.entity";

/**
 * Controller quản lý template tin nhắn nhanh và topics
 * CRUD đầy đủ cho quick reply templates và topics
 */
@UseGuards(JwtAuthGuard)
@Controller("quick-reply-templates")
export class QuickReplyTemplateController {
  constructor(private readonly service: QuickReplyTemplateService) {}

  // ========================================================================
  // TOPIC MANAGEMENT
  // ========================================================================

  /**
   * Lấy topics theo channelId hoặc channelIds
   * GET /quick-reply-templates/topics?channelId=1
   * GET /quick-reply-templates/topics?channelIds=1,2,3
   */
  @Get("topics")
  async getTopics(
    @Query("channelId") channelId?: string,
    @Query("channelIds") channelIds?: string,
  ): Promise<QuickReplyTemplateTopicEntity[]> {
    if (channelIds) {
      const ids = channelIds.split(",").map((id) => parseInt(id, 10));
      return this.service.getTopicsByChannelIds(ids);
    }

    if (channelId) {
      return this.service.getTopicsByChannelId(parseInt(channelId, 10));
    }

    return [];
  }

  /**
   * Tạo topic mới
   * POST /quick-reply-templates/topics
   */
  @Post("topics")
  async createTopic(
    @CurrentUserId() userId: number,
    @Body() dto: CreateTopicDto,
  ): Promise<QuickReplyTemplateTopicEntity> {
    return this.service.createTopic(userId, dto);
  }

  /**
   * Cập nhật topic
   * PUT /quick-reply-templates/topics/:id
   */
  @Put("topics/:id")
  async updateTopic(
    @CurrentUserId() userId: number,
    @Param("id") id: string,
    @Body() dto: UpdateTopicDto,
  ): Promise<QuickReplyTemplateTopicEntity> {
    return this.service.updateTopic(userId, id, dto);
  }

  /**
   * Xóa topic
   * DELETE /quick-reply-templates/topics/:id
   */
  @Delete("topics/:id")
  async deleteTopic(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.service.deleteTopic(id);
    return { success: true };
  }

  // ========================================================================
  // TEMPLATE MANAGEMENT
  // ========================================================================


  /**
   * Tạo template mới
   * POST /quick-reply-templates
   */
  @Post()
  async create(
    @CurrentUserId() userId: number,
    @Body() dto: CreateQuickReplyTemplateDto,
  ): Promise<QuickReplyTemplateEntity> {
    return this.service.create(userId, dto);
  }

  /**
   * Lấy tất cả template của một hoặc nhiều channels
   * GET /quick-reply-templates?channelId=1 (single channel)
   * GET /quick-reply-templates?channelIds=1,2,3 (multiple channels, cho group chat)
   */
  @Get()
  async findTemplates(
    @Query("channelId") channelId?: string,
    @Query("channelIds") channelIds?: string,
  ): Promise<QuickReplyTemplateEntity[]> {
    // Nếu có channelIds (group chat)
    if (channelIds) {
      const ids = channelIds.split(",").map((id) => parseInt(id, 10));
      return this.service.findByChannelIds(ids);
    }

    // Nếu có channelId (single channel)
    if (channelId) {
      return this.service.findByChannelId(parseInt(channelId, 10));
    }

    // Không có channelId nào -> return empty
    return [];
  }

  /**
   * Lấy template theo ID
   * GET /quick-reply-templates/:id
   */
  @Get(":id")
  async findById(@Param("id") id: string): Promise<QuickReplyTemplateEntity> {
    return this.service.findById(id);
  }

  /**
   * Cập nhật template
   * PUT /quick-reply-templates/:id
   */
  @Put(":id")
  async update(
    @CurrentUserId() userId: number,
    @Param("id") id: string,
    @Body() dto: UpdateQuickReplyTemplateDto,
  ): Promise<QuickReplyTemplateEntity> {
    return this.service.update(userId, id, dto);
  }


  /**
   * Xóa template
   * DELETE /quick-reply-templates/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.service.delete(id);
    return { success: true };
  }

  // ========================================================================
  // TEMPLATE SYNCHRONIZATION
  // ========================================================================

  /**
   * Đồng bộ templates từ channel nguồn sang các channel đích
   * POST /quick-reply-templates/sync
   * 
   * Body:
   * {
   *   "sourceChannelId": 1,
   *   "templateIds": ["uuid1", "uuid2"],
   *   "destinationChannelIds": [4, 5, 6],
   *   "replaceExisting": false
   * }
   */
  @Post("sync")
  async syncTemplates(
    @CurrentUserId() userId: number,
    @Body() dto: SyncTemplatesDto,
  ): Promise<{
    success: boolean;
    summary: {
      sourceChannel: number;
      destinationChannels: number[];
      totalTemplatesProcessed: number;
      created: number;
      topicsCreated: number;
    };
    details: Array<{
      channelId: number;
      created: number;
      topicsCreated: number;
      templates: Array<{
        originalId: string;
        newId: string;
        topicName?: string;
      }>;
    }>;
  }> {
    return this.service.syncTemplates(userId, dto);
  }
}

