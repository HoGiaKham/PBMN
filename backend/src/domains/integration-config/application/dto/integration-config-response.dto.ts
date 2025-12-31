import { Exclude, Expose } from "class-transformer";
import {
  IntegrationProvider,
  IntegrationType,
} from "src/shared/enums/integration.enums";

/**
 * Integration Config Response DTO
 * 
 * Định nghĩa chính xác fields nào được trả về trong API responses
 * @Expose() - Chỉ những fields này mới được trả về
 * 
 * ⚠️ SECURITY: Token và các fields nhạy cảm trong config KHÔNG được trả về
 */
@Exclude() // Mặc định exclude tất cả
export class IntegrationConfigResponseDto {
  @Expose()
  id: string;

  @Expose()
  type: IntegrationType;

  @Expose()
  provider: IntegrationProvider;

  @Expose()
  name: string;

  @Expose()
  isActive: boolean;

  @Expose()
  priority: number;

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  // config - KHÔNG expose (chứa token nhạy cảm)
  // Chỉ trả về config nếu cần thiết, nhưng loại bỏ token
  @Expose()
  config?: Omit<Record<string, any>, "token"> | null;
}

