import { Body, Controller, Delete, Get, Param, Put, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { ConversationTagsService } from "./conversation-tags.service";
import { CreateTagDto } from "./dto/create-tag.dto";
import { UpdateTagDto } from "./dto/update-tag.dto";
import { AssignTagDto } from "./dto/assign-tag.dto";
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
   * Lấy tất cả tags
   * GET /conversation-tags/tags
   */
  @Get("tags")
  async getAllTags(): Promise<TagEntity[]> {
    return this.service.getAllTags();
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
}
