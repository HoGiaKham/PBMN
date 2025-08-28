import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { HttpResult } from "src/common/dto/http-result.dto";
import { PaginatedResult } from "src/common/dto/paginated-result.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { NotificationPayload } from "src/interfaces/websocket/types/notification.type";
import { GetNotificationsDto } from "./dto/get-notifications.dto";
import { UpdateNotifcationDto } from "./dto/update-notification.dto";
import { Notification } from "./entities/notification.entity";
import { NotificationService } from "./notifications.service";

@UseGuards(JwtAuthGuard)
@Controller("notifications")
export class NotificationController {
  constructor(private readonly notifications: NotificationService) {}

  // GET /notifications?isRead=&type=&status=&page=&limit=&search=
  @Get()
  async getNotifications(
    @CurrentUserId() userId: number,
    @Query() query: GetNotificationsDto,
  ): Promise<PaginatedResult<Notification>> {
    return this.notifications.getNotifications(userId, query);
  }

  // PUT /notifications/:id/read  { isRead: true|false }
  @Put(":id/read")
  async markRead(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateNotifcationDto,
  ): Promise<HttpResult> {
    return this.notifications.markRead(userId, id, dto);
  }

  // DELETE /notifications/:id
  @Delete(":id")
  async delete(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ): Promise<HttpResult> {
    return this.notifications.remove(userId, id);
  }

  @Post("broadcast")
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async broadcast(@Body() dto: NotificationPayload): Promise<HttpResult> {
    return this.notifications.notifyAll(dto);
  }
}
