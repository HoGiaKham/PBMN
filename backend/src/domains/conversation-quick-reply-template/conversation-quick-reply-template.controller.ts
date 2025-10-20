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
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { ConversationQuickReplyTemplateService } from "./conversation-quick-reply-template.service";
import { CreateConversationQuickReplyTemplateDto } from "./dto/create-conversation-quick-reply-template.dto";
import { UpdateConversationQuickReplyTemplateDto } from "./dto/update-conversation-quick-reply-template.dto";
import { ConversationQuickReplyTemplateEntity } from "./entities/conversation-quick-reply-template.entity";

/**
 * Controller quản lý template tin nhắn nhanh
 * CRUD đầy đủ cho quick reply templates
 */
@UseGuards(JwtAuthGuard)
@Controller("conversation-quick-reply-templates")
export class ConversationQuickReplyTemplateController {
  constructor(private readonly service: ConversationQuickReplyTemplateService) {}

  /**
   * Tạo template mới
   * POST /conversation-quick-reply-templates
   */
  @Post()
  async create(
    @CurrentUserId() userId: number,
    @Body() dto: CreateConversationQuickReplyTemplateDto,
  ): Promise<ConversationQuickReplyTemplateEntity> {
    return this.service.create(userId, dto);
  }

  /**
   * Lấy tất cả template (có phân trang)
   * GET /conversation-quick-reply-templates?page=1&limit=20
   */
  @Get()
  async findAll(@Query() query: PaginatedQuery): Promise<{ data: ConversationQuickReplyTemplateEntity[]; total: number; page: number; limit: number }> {
    const templates = await this.service.findAll();
    const total = templates.length;
    const { page, limit } = query;
    
    // Phân trang thủ công (có thể optimize bằng database query)
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedTemplates = templates.slice(startIndex, endIndex);
    
    return {
      data: paginatedTemplates,
      total,
      page,
      limit,
    };
  }

  /**
   * Lấy template theo ID
   * GET /conversation-quick-reply-templates/:id
   */
  @Get(":id")
  async findById(@Param("id") id: string): Promise<ConversationQuickReplyTemplateEntity> {
    return this.service.findById(id);
  }

  /**
   * Lấy template của user hiện tại
   * GET /conversation-quick-reply-templates/my
   */
  @Get("my")
  async findMyTemplates(@CurrentUserId() userId: number): Promise<ConversationQuickReplyTemplateEntity[]> {
    return this.service.findAllByUserId(userId);
  }

  /**
   * Cập nhật template
   * PUT /conversation-quick-reply-templates/:id
   */
  @Put(":id")
  async update(
    @CurrentUserId() userId: number,
    @Param("id") id: string,
    @Body() dto: UpdateConversationQuickReplyTemplateDto,
  ): Promise<ConversationQuickReplyTemplateEntity> {
    return this.service.update(userId, id, dto);
  }


  /**
   * Xóa template
   * DELETE /conversation-quick-reply-templates/:id
   */
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.service.delete(id);
    return { success: true };
  }
}
