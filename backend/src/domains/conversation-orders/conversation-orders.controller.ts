import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { ConversationOrdersService } from "./conversation-orders.service";
import { CreateConversationOrderDto } from "./dto/create-conversation-order.dto";
import { UpdateConversationOrderDto } from "./dto/update-conversation-order.dto";
import { ConversationOrderEntity } from "./entities/conversation-order.entity";

/**
 * Controller quản lý đơn hàng từ conversations
 * CRUD đầy đủ cho orders
 */
@UseGuards(JwtAuthGuard)
@Controller("conversation-orders")
export class ConversationOrdersController {
  constructor(private readonly service: ConversationOrdersService) {}

  /**
   * Tạo đơn hàng mới
   * POST /conversation-orders
   */
  @Post()
  async create(
    @CurrentUserId() userId: number,
    @Body() dto: CreateConversationOrderDto,
  ): Promise<ConversationOrderEntity> {
    return this.service.create(userId, dto);
  }

  /**
   * Lấy tất cả đơn hàng
   * GET /conversation-orders
   */
  @Get()
  async findAll(): Promise<ConversationOrderEntity[]> {
    return this.service.findAll();
  }

  /**
   * Lấy đơn hàng theo ID
   * GET /conversation-orders/:id
   */
  @Get(":id")
  async findById(@Param("id", ParseIntPipe) id: number): Promise<ConversationOrderEntity> {
    return this.service.findById(id);
  }

  /**
   * Lấy tất cả đơn hàng của một conversation
   * GET /conversation-orders/conversation/:conversationId
   */
  @Get("conversation/:conversationId")
  async findAllByConversationId(
    @Param("conversationId") conversationId: string,
  ): Promise<ConversationOrderEntity[]> {
    return this.service.findAllByConversationId(conversationId);
  }

  /**
   * Cập nhật đơn hàng
   * PUT /conversation-orders/:id
   */
  @Put(":id")
  async update(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateConversationOrderDto,
  ): Promise<ConversationOrderEntity> {
    return this.service.update(userId, id, dto);
  }

  /**
   * Xóa đơn hàng
   * DELETE /conversation-orders/:id
   */
  @Delete(":id")
  async delete(@Param("id", ParseIntPipe) id: number): Promise<{ success: boolean }> {
    await this.service.delete(id);
    return { success: true };
  }
}
