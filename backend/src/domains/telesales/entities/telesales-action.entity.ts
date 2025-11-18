import { Column, Entity, Index } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("telesales_action")
@Index("idx_telesales_action_code", ["code"], { unique: true })
@Index("idx_telesales_action_is_active", ["isActive"])
export class TelesalesActionEntity extends BaseSnowflakeEntity {
  @Column({ length: 100 })
  code: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: "text", nullable: true })
  description?: string | null;

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean;

  @Column({ type: "jsonb", nullable: true })
  metadata?: Record<string, any> | null;
}


