import { Body, Controller, Delete, Get, Param, Put, Post, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { ConversationTagsService } from "./conversation-tags.service";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import { AssignTagDto } from "./dto/assign-tag.dto";
import { SyncTagsDto } from "./dto/sync-tags.dto";
import { TagEntity } from "./entities/tag.entity";

/**
 * Controller quản lý Tags và Tag Assignment
 * Gộp tất cả endpoints vào 1 controller để đơn giản
 */
@UseGuards(JwtAuthGuard)
@Controller("conversation-tags")
export class ConversationTagsController {
  constructor(private readonly service: ConversationTagsService) {}

  // ========================================================================
  // TAG MANAGEMENT
  // ========================================================================

  /**
   * Lấy tất cả tags của một hoặc nhiều channels
   * GET /conversation-tags/tags?channelId=1 (single channel)
   * GET /conversation-tags/tags?channelIds=1,2,3 (multiple channels, cho group chat)
   */
  @Get("tags")
  async getTags(
    @Query("channelId") channelId?: string,
    @Query("channelIds") channelIds?: string,
  ): Promise<TagEntity[]> {
    // Nếu có channelIds (group chat)
    if (channelIds) {
      const ids = channelIds.split(",").map((id) => parseInt(id, 10));
      return this.service.getTagsByChannelIds(ids);
    }

    // Nếu có channelId (single channel)
    if (channelId) {
      return this.service.getTagsByChannelId(parseInt(channelId, 10));
    }

    // Không có channelId nào -> return empty
    return [];
  }

  /**
   * Tạo tag mới
   * POST /conversation-tags/tags
   */
  @Post("tags")
  async createTag(
    @CurrentUserId() userId: number,
    @Body() dto: CreateTagDto,
  ): Promise<TagEntity> {
    return this.service.createTag(userId, dto);
  }

  /**
   * Cập nhật tag
   * PUT /conversation-tags/tags/:id
   */
  @Put("tags/:id")
  async updateTag(
    @CurrentUserId() userId: number,
    @Param("id") id: number,
    @Body() dto: UpdateTagDto,
  ): Promise<TagEntity> {
    return this.service.updateTag(userId, id, dto);
  }

  /**
   * Xóa tag
   * DELETE /conversation-tags/tags/:id
   */
  @Delete("tags/:id")
  async deleteTag(@Param("id") id: number): Promise<{ success: boolean }> {
    await this.service.deleteTag(id);
    return { success: true };
  }

  // ========================================================================
  // TAG ASSIGNMENT
  // ========================================================================

  /**
   * Lấy tags của một conversation
   * GET /conversation-tags/:conversationId
   */
  @Get(":conversationId")
  async getConversationTags(@Param("conversationId") conversationId: number): Promise<TagEntity[]> {
    return this.service.getConversationTags(conversationId);
  }

  /**
   * Gắn tag vào conversation
   * POST /conversation-tags/assign
   */
  @Post("assign")
  async assignTag(
    @CurrentUserId() userId: number,
    @Body() dto: AssignTagDto,
  ): Promise<TagEntity> {
    return this.service.assignTag(userId, dto);
  }

  /**
   * Gỡ tag khỏi conversation
   * DELETE /conversation-tags/:conversationId/tags/:tagId
   */
  @Delete(":conversationId/tags/:tagId")
  async unassignTag(
    @Param("conversationId") conversationId: number,
    @Param("tagId") tagId: number,
  ): Promise<{ success: boolean }> {
    await this.service.unassignTag(conversationId, tagId);
    return { success: true };
  }

  // ========================================================================
  // TAG SYNCHRONIZATION
  // ========================================================================

  /**
   * Đồng bộ tags từ channel nguồn sang các channel đích
   * POST /conversation-tags/sync
   * 
   * Body:
   * {
   *   "sourceChannelId": 1,
   *   "tagIds": [1, 2, 3],
   *   "destinationChannelIds": [4, 5, 6],
   *   "replaceExisting": true
   * }
   */
  @Post("sync")
  async syncTags(
    @CurrentUserId() userId: number,
    @Body() dto: SyncTagsDto,
  ): Promise<{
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
    return this.service.syncTags(userId, dto);
  }
}
