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
import { PageWelcomeMessage } from "./entities/facebook-page-welcome-message.entity";
import { PageWelcomeMessageService } from "./facebook-page-welcome-message.service";

@UseGuards(JwtAuthGuard)
@Controller("facebook/page-welcome-message")
export class PageWelcomeMessageController {
  constructor(private readonly service: PageWelcomeMessageService) {}

  @Post()
  async createOrUpdate(
    @CurrentUserId() userId: number,
    @Body("name") name: string,
    @Body("config") config: Record<string, any>,
    @Body("id") id?: number,
  ): Promise<PageWelcomeMessage> {
    return this.service.createOrUpdate(userId, name, config, id);
  }

  @Get()
  async findAll(
    @CurrentUserId() userId: number,
    @Query("page") page = 1,
    @Query("limit") limit = 10,
  ): Promise<PaginatedResult<PageWelcomeMessage>> {
    return this.service.findAll(userId, Number(page), Number(limit));
  }

  @Get(":id")
  async findOne(
    @CurrentUserId() userId: number,
    @Param("id") id: number,
  ): Promise<PageWelcomeMessage> {
    return this.service.findOne(id, userId);
  }

  @Put(":id")
  async update(
    @CurrentUserId() userId: number,
    @Param("id") id: number,
    @Body("name") name: string,
    @Body("config") config: Record<string, any>,
  ): Promise<PageWelcomeMessage> {
    return this.service.createOrUpdate(userId, name, config, id);
  }

  @Delete(":id")
  async remove(
    @CurrentUserId() userId: number,
    @Param("id") id: number,
  ): Promise<{ success: boolean }> {
    await this.service.remove(id, userId);
    return { success: true };
  }
}
