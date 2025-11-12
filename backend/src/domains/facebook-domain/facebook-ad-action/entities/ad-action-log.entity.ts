import { Entity, Column, Index } from "typeorm";
import {
  AdActionType,
  AdEntityType,
  AdActionStatus,
} from "../types/enums/ad-action-log.enum";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Index("idx_ad_action_logs_ad_account_id", ["adAccountId"])
@Index("idx_ad_action_logs_entity_type", ["entityType"])
@Index("idx_ad_action_logs_action_type", ["actionType"])
@Index("idx_ad_action_logs_description", ["description"])
@Index("idx_ad_action_logs_status", ["status"])
@Index("idx_ad_action_logs_created_at", ["createdAt"])
@Index("idx_ad_action_logs_updated_at", ["updatedAt"])
@Entity("ad_action_logs")
export class AdActionLog extends BaseSnowflakeEntity {
  @Column({ name: "ad_account_id" })
  adAccountId: string;

  @Column({ type: "json", nullable: true, name: "source_ad_ids" })
  sourceAdIds?: string[];

  @Column({ type: "enum", enum: AdEntityType, name: "entity_type" })
  entityType: AdEntityType;

  @Column({ type: "enum", enum: AdActionType, name: "action_type" })
  actionType: AdActionType;

  @Column({ type: "varchar", length: 255, nullable: true, name: "description" })
  description?: string;

  @Column({ type: "json", name: "payload" })
  payload: any;

  @Column({ type: "json", nullable: true, name: "response" })
  response?: any;

  @Column({ type: "json", nullable: true, name: "error" })
  error?: any;

  @Column({
    type: "enum",
    enum: AdActionStatus,
    default: AdActionStatus.PENDING,
    name: "status",
  })
  status: AdActionStatus;
}
