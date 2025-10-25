import { Type } from "class-transformer";
import { IsDate, IsNumber, IsOptional, Min } from "class-validator";

/**
 * DTO cho việc lấy danh sách messages theo conversation ID với pagination
 * Messages sẽ được sắp xếp theo thời gian gửi (mới nhất → cũ nhất)
 * Pagination dựa trên cursor (sentAt timestamp) để tránh duplicate khi có tin nhắn mới
 */
export class GetMessagesDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 50; // Mặc định 50 messages

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  cursor?: Date; // sentAt timestamp để bắt đầu load (exclusive) - lấy messages cũ hơn
}

