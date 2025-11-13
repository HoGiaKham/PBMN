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
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { PageWelcomeMessage } from "./entities/page-welcome-message.entity";
import { PageWelcomeMessageService } from "./page-welcome-message.service";
import { ListPageWelcomeMessageQueryDto } from "./dto/list-page-welcome-message.dto";

@UseGuards(JwtAuthGuard)
@Controller("page-welcome-message")
export class PageWelcomeMessageController {
  constructor(private readonly service: PageWelcomeMessageService) {}

  @Post()
  async createOrUpdate(
    @CurrentUserId() userId: string,
    @Body("name") name: string,
    @Body("config") config: Record<string, any>,
    @Body("id") id?: string,
  ): Promise<PageWelcomeMessage> {
    const normalizedId = id ? String(id) : undefined;
    return this.service.createOrUpdate(userId, name, config, normalizedId);
  }

  @Get()
  async findAll(
    @CurrentUserId() userId: string,
    @Query() query: ListPageWelcomeMessageQueryDto,
  ): Promise<PaginatedResult<PageWelcomeMessage>> {
    return this.service.findAll(userId, query.page, query.limit);
  }

  @Get(":id")
  async findOne(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<PageWelcomeMessage> {
    return this.service.findOne(id, userId);
  }

  @Put(":id")
  async update(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body("name") name: string,
    @Body("config") config: Record<string, any>,
  ): Promise<PageWelcomeMessage> {
    return this.service.createOrUpdate(userId, name, config, id);
  }

  @Delete(":id")
  async remove(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<{ success: boolean }> {
    await this.service.remove(id, userId);
    return { success: true };
  }
}
