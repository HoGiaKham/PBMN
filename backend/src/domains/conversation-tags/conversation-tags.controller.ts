import { Body, Controller, Delete, Get, Param, Put, Post, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { ConversationTagsService } from "./conversation-tags.service";
import { CreateConversationTagDto } from "./dto/create-conversation-tag.dto";
import { UpdateConversationTagDto } from "./dto/update-conversation-tag.dto";
import { ConversationTagEntity } from "./entities/conversation-tag.entity";

/**
 * Controller quản lý tags cho conversations
 * Endpoints: CRUD operations cho tags
 */
@UseGuards(JwtAuthGuard)
@Controller("conversation-tags")
export class ConversationTagsController {
  constructor(private readonly tagsService: ConversationTagsService) {}

  /**
   * Lấy tất cả tags của một conversation
   * GET /conversation-tags/conversation/:conversationId
   */
  @Get("conversation/:conversationId")
  async getTagsByConversation(
    @Param("conversationId") conversationId: number,
  ): Promise<ConversationTagEntity[]> {
    return this.tagsService.getTagsByConversationId(conversationId);
  }

  /**
   * Tạo tag mới cho conversation
   * POST /conversation-tags
   */
  @Post()
  async createTag(
    @CurrentUserId() userId: number,
    @Body() dto: CreateConversationTagDto,
  ): Promise<ConversationTagEntity> {
    return this.tagsService.createTag(userId, dto);
  }

  /**
   * Cập nhật tag
   * PUT /conversation-tags/:id
   */
  @Put(":id")
  async updateTag(
    @CurrentUserId() userId: number,
    @Param("id") id: number,
    @Body() dto: UpdateConversationTagDto,
  ): Promise<ConversationTagEntity> {
    return this.tagsService.updateTag(userId, id, dto);
  }

  /**
   * Xóa tag
   * DELETE /conversation-tags/:id
   */
  @Delete(":id")
  async deleteTag(@Param("id") id: number): Promise<{ success: boolean }> {
    await this.tagsService.deleteTag(id);
    return { success: true };
  }

  /**
   * Xóa tất cả tags của một conversation
   * DELETE /conversation-tags/conversation/:conversationId
   */
  @Delete("conversation/:conversationId")
  async deleteAllTags(
    @Param("conversationId") conversationId: number,
  ): Promise<{ success: boolean }> {
    await this.tagsService.deleteTagsByConversationId(conversationId);
    return { success: true };
  }
}

