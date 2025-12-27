import { IsInt, IsPositive, Min } from "class-validator";

export class RescheduleScheduledActionDto {
  /**
   * ID của scheduled action (jobId) trong schedulerMetadata
   * Dùng để xác định job trong BullMQ và scheduled action trong metadata
   */
  jobId: string;

  /**
   * Delay mới tính bằng milliseconds
   * Ví dụ: 60000 = 1 phút, 3600000 = 1 giờ
   */
  @IsInt()
  @IsPositive()
  @Min(1000) // Tối thiểu 1 giây
  delayMs: number;
}

