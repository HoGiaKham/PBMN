// notifications.dto.ts
import { Type } from "class-transformer";
import { IsBoolean, IsEnum, IsOptional, IsString } from "class-validator";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { NotificationStatus } from "../../enums/notification-status.enum";
import { NotificationType } from "../../enums/notification-type.enum";

export class GetNotificationsDto extends PaginatedQuery {
  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isRead?: boolean;

  @IsOptional()
  @IsEnum(NotificationType)
  type?: NotificationType;

  @IsOptional()
  @IsEnum(NotificationStatus)
  status?: NotificationStatus;

  @IsOptional()
  @IsString()
  search?: string; // tìm theo title/content
}

export class UpdateReadDto {
  @IsBoolean()
  @Type(() => Boolean)
  isRead: boolean = true;
}

