import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { PageWelcomeMessageService } from "./facebook-page-welcome-message.service";
import { PageWelcomeMessage } from "./entities/facebook-page-welcome-message.entity";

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
  ): Promise<PageWelcomeMessage[]> {
    return this.service.findAll(userId);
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
