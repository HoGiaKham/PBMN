// src/shared/workflow-logs/entities/workflow-ad-event.entity.ts
import { Column, Entity, Index } from "typeorm";
import { AdEventType, AdEventResult } from "../../application/enums/workflow-log.enums";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity({ name: "workflow_ad_events" })
@Index("idx_wf_ad_batch_account", ["batchId", "workflowAccountRunId"])
@Index("idx_wf_ad_adId", ["adId"])
@Index("idx_wf_ad_eventAt", ["eventAt"])
@Index("idx_wf_ad_type_result", ["eventType", "result"])
export class WorkflowAdEvent extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "batch_id" })
  batchId: string;

  @Column({ type: "uuid", name: "workflow_run_id" })
  workflowRunId: string;

  @Column({ type: "uuid", name: "workflow_account_run_id" })
  workflowAccountRunId: string;

  @Column({ type: "varchar", length: 64, name: "ad_id" })
  adId: string;

  @Column({ type: "enum", enum: AdEventType, name: "event_type" })
  eventType: AdEventType;

  @Column({
    type: "enum",
    enum: AdEventResult,
    default: AdEventResult.OK,
    name: "result",
  })
  result: AdEventResult;

  @Column({ type: "varchar", length: 128, nullable: true, name: "reason" })
  reason?: string;

  @Column({ type: "varchar", length: 64, nullable: true, name: "rule_id" })
  ruleId?: string;

  @Column({ type: "json", nullable: true, name: "data" })
  data?: Record<string, any>;

  @Column({ type: "timestamptz", precision: 6, name: "event_at" })
  eventAt: Date;
}
