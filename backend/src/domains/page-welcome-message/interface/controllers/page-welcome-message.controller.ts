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
import { PageWelcomeMessage } from "../../domain/entities/page-welcome-message.entity";
import { ListPageWelcomeMessageQueryDto } from "../../application/dto/list-page-welcome-message.dto";
import { CreateOrUpdatePageWelcomeMessageUseCase } from "../../application/use-cases/create-or-update-page-welcome-message.usecase";
import { FindAllPageWelcomeMessagesUseCase } from "../../application/use-cases/find-all-page-welcome-messages.usecase";
import { FindOnePageWelcomeMessageUseCase } from "../../application/use-cases/find-one-page-welcome-message.usecase";
import { RemovePageWelcomeMessageUseCase } from "../../application/use-cases/remove-page-welcome-message.usecase";

@UseGuards(JwtAuthGuard)
@Controller("page-welcome-message")
export class PageWelcomeMessageController {
  constructor(
    private readonly createOrUpdatePageWelcomeMessageUseCase: CreateOrUpdatePageWelcomeMessageUseCase,
    private readonly findAllPageWelcomeMessagesUseCase: FindAllPageWelcomeMessagesUseCase,
    private readonly findOnePageWelcomeMessageUseCase: FindOnePageWelcomeMessageUseCase,
    private readonly removePageWelcomeMessageUseCase: RemovePageWelcomeMessageUseCase,
  ) {}

  @Post()
  async createOrUpdate(
    @CurrentUserId() userId: string,
    @Body("name") name: string,
    @Body("config") config: Record<string, any>,
    @Body("id") id?: string,
  ): Promise<PageWelcomeMessage> {
    const normalizedId = id ? String(id) : undefined;
    return this.createOrUpdatePageWelcomeMessageUseCase.execute(
      userId,
      name,
      config,
      normalizedId,
    );
  }

  @Get()
  async findAll(
    @CurrentUserId() userId: string,
    @Query() query: ListPageWelcomeMessageQueryDto,
  ): Promise<PaginatedResult<PageWelcomeMessage>> {
    return this.findAllPageWelcomeMessagesUseCase.execute(
      userId,
      query.page,
      query.limit,
    );
  }

  @Get(":id")
  async findOne(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<PageWelcomeMessage> {
    return this.findOnePageWelcomeMessageUseCase.execute(id, userId);
  }

  @Put(":id")
  async update(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body("name") name: string,
    @Body("config") config: Record<string, any>,
  ): Promise<PageWelcomeMessage> {
    return this.createOrUpdatePageWelcomeMessageUseCase.execute(
      userId,
      name,
      config,
      id,
    );
  }

  @Delete(":id")
  async remove(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<{ success: boolean }> {
    await this.removePageWelcomeMessageUseCase.execute(id, userId);
    return { success: true };
  }
}

