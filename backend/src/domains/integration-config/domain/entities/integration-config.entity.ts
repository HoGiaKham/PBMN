import {
  Column,
  Entity,
  Index,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { IntegrationProvider, IntegrationType } from "src/shared/enums/integration.enums";

/**
 * Entity cho Integration Config
 * Quản lý cấu hình các tích hợp bên thứ 3 (GHN, GHTK, MISA, VNPay, etc.)
 * Mỗi loại tích hợp có thể có nhiều tài khoản
 */
@Entity("integration_configs")
@Index(["provider", "isActive"]) // Index cho query theo provider và trạng thái
@Index(["provider", "name"]) // Index cho unique constraint
@Index(["type", "isActive"]) // Index cho query theo type và trạng thái
export class IntegrationConfigEntity extends BaseSnowflakeEntity {
  /**
   * Loại tích hợp (shipping, accounting, payment, etc.)
   */
  @Column({
    type: "enum",
    enum: IntegrationType,
    name: "type",
  })
  type: IntegrationType;

  /**
   * Provider tích hợp (provider code)
   */
  @Column({
    type: "enum",
    enum: IntegrationProvider,
    name: "provider",
  })
  provider: IntegrationProvider;

  /**
   * Tên cấu hình (để phân biệt nhiều tài khoản cùng provider)
   */
  @Column({ type: "varchar", length: 255, name: "name" })
  name: string;

  /**
   * Trạng thái bật/tắt
   */
  @Column({
    type: "boolean",
    default: true,
    name: "is_active",
  })
  isActive: boolean;

  /**
   * Thông tin cấu hình (JSON) - chứa token, clientSource, và các thông tin bí mật khác
   * Ví dụ cho GHTK: { token: "...", clientSource: "...", baseUrl: "..." }
   * Ví dụ cho GHN: { token: "...", shopId: "...", ... }
   */
  @Column({ type: "json", name: "config" })
  config: Record<string, any>;

  /**
   * Mô tả/ghi chú
   */
  @Column({ type: "text", nullable: true, name: "description" })
  description?: string;

  /**
   * Thứ tự ưu tiên (nếu có nhiều config cùng provider, dùng cái có priority cao nhất)
   */
  @Column({
    type: "integer",
    default: 0,
    name: "priority",
  })
  priority: number;

  /**
   * Metadata bổ sung (JSON)
   */
  @Column({ type: "json", nullable: true, name: "metadata" })
  metadata?: Record<string, any>;
}

