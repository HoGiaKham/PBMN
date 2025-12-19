import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { CreateTagDto } from "../../application/dto/create-tag.dto";
import { UpdateTagDto } from "../../application/dto/update-tag.dto";
import { AssignTagDto } from "../../application/dto/assign-tag.dto";
import { SyncTagsDto } from "../../application/dto/sync-tags.dto";
import { TagEntity } from "../../domain/entities/tag.entity";
import { GetTagsByChannelIdUseCase } from "../../application/use-cases/get-tags-by-channel-id.usecase";
import { GetTagsByChannelIdsUseCase } from "../../application/use-cases/get-tags-by-channel-ids.usecase";
import { CreateTagUseCase } from "../../application/use-cases/create-tag.usecase";
import { UpdateTagUseCase } from "../../application/use-cases/update-tag.usecase";
import { DeleteTagUseCase } from "../../application/use-cases/delete-tag.usecase";
import { GetConversationTagsUseCase } from "../../application/use-cases/get-conversation-tags.usecase";
import { AssignTagUseCase } from "../../application/use-cases/assign-tag.usecase";
import { UnassignTagUseCase } from "../../application/use-cases/unassign-tag.usecase";
import { SyncTagsUseCase } from "../../application/use-cases/sync-tags.usecase";

/**
 * Controller quản lý Tags và Tag Assignment
 */
@UseGuards(JwtAuthGuard)
@Controller("conversation-tags")
export class ConversationTagsController {
  constructor(
    private readonly getTagsByChannelIdUseCase: GetTagsByChannelIdUseCase,
    private readonly getTagsByChannelIdsUseCase: GetTagsByChannelIdsUseCase,
    private readonly createTagUseCase: CreateTagUseCase,
    private readonly updateTagUseCase: UpdateTagUseCase,
    private readonly deleteTagUseCase: DeleteTagUseCase,
    private readonly getConversationTagsUseCase: GetConversationTagsUseCase,
    private readonly assignTagUseCase: AssignTagUseCase,
    private readonly unassignTagUseCase: UnassignTagUseCase,
    private readonly syncTagsUseCase: SyncTagsUseCase,
  ) {}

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
      const ids = channelIds
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id.length > 0);
      return this.getTagsByChannelIdsUseCase.execute(ids);
    }

    // Nếu có channelId (single channel)
    if (channelId) {
      return this.getTagsByChannelIdUseCase.execute(channelId);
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
    @CurrentUserId() userId: string,
    @Body() dto: CreateTagDto,
  ): Promise<TagEntity> {
    return this.createTagUseCase.execute(userId, dto);
  }

  /**
   * Cập nhật tag
   * PUT /conversation-tags/tags/:id
   */
  @Put("tags/:id")
  async updateTag(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateTagDto,
  ): Promise<TagEntity> {
    return this.updateTagUseCase.execute(userId, id, dto);
  }

  /**
   * Xóa tag
   * DELETE /conversation-tags/tags/:id
   */
  @Delete("tags/:id")
  async deleteTag(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.deleteTagUseCase.execute(id);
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
  async getConversationTags(
    @Param("conversationId") conversationId: string,
  ): Promise<TagEntity[]> {
    return this.getConversationTagsUseCase.execute(conversationId);
  }

  /**
   * Gắn tag vào conversation
   * POST /conversation-tags/assign
   */
  @Post("assign")
  async assignTag(
    @CurrentUserId() userId: string,
    @Body() dto: AssignTagDto,
  ): Promise<TagEntity> {
    return this.assignTagUseCase.execute(userId, dto);
  }

  /**
   * Gỡ tag khỏi conversation
   * DELETE /conversation-tags/:conversationId/tags/:tagId
   */
  @Delete(":conversationId/tags/:tagId")
  async unassignTag(
    @Param("conversationId") conversationId: string,
    @Param("tagId") tagId: string,
  ): Promise<{ success: boolean }> {
    await this.unassignTagUseCase.execute(conversationId, tagId);
    return { success: true };
  }

  // ========================================================================
  // TAG SYNCHRONIZATION
  // ========================================================================

  /**
   * Đồng bộ tags từ channel nguồn sang các channel đích
   * POST /conversation-tags/sync
   */
  @Post("sync")
  async syncTags(
    @CurrentUserId() userId: string,
    @Body() dto: SyncTagsDto,
  ): Promise<{
    success: boolean;
    summary: {
      sourceChannel: string;
      destinationChannels: string[];
      totalTagsProcessed: number;
      created: number;
      updated: number;
      skipped: number;
    };
    details: Array<{
      channelId: string;
      created: number;
      updated: number;
      skipped: number;
    }>;
  }> {
    return this.syncTagsUseCase.execute(userId, dto);
  }
}
