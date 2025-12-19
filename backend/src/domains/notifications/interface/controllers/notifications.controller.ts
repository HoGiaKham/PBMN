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
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { NotificationPayload } from "src/shared/types/notification.type";
import { GetNotificationsDto } from "../../application/dto/get-notifications.dto";
import { UpdateNotifcationDto } from "../../application/dto/update-notification.dto";
import { Notification } from "../../domain/entities/notification.entity";
import { GetNotificationsUseCase } from "../../application/use-cases/get-notifications.usecase";
import { MarkReadUseCase } from "../../application/use-cases/mark-read.usecase";
import { RemoveNotificationUseCase } from "../../application/use-cases/remove-notification.usecase";
import { NotifyAllUseCase } from "../../application/use-cases/notify-all.usecase";

@UseGuards(JwtAuthGuard)
@Controller("notifications")
export class NotificationController {
  constructor(
    private readonly getNotificationsUseCase: GetNotificationsUseCase,
    private readonly markReadUseCase: MarkReadUseCase,
    private readonly removeNotificationUseCase: RemoveNotificationUseCase,
    private readonly notifyAllUseCase: NotifyAllUseCase,
  ) {}

  // GET /notifications?isRead=&type=&status=&page=&limit=&search=
  @Get()
  async getNotifications(
    @CurrentUserId() userId: string,
    @Query() query: GetNotificationsDto,
  ): Promise<PaginatedResult<Notification>> {
    return this.getNotificationsUseCase.execute(userId, query);
  }

  // PUT /notifications/:id/read  { isRead: true|false }
  @Put(":id/read")
  async markRead(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
    @Body() dto: UpdateNotifcationDto,
  ): Promise<HttpResult> {
    return this.markReadUseCase.execute(userId, id, dto);
  }

  // DELETE /notifications/:id
  @Delete(":id")
  async delete(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<HttpResult> {
    return this.removeNotificationUseCase.execute(userId, id);
  }

  @Post("broadcast")
  async broadcast(@Body() dto: NotificationPayload): Promise<HttpResult> {
    return this.notifyAllUseCase.execute(dto);
  }
}

