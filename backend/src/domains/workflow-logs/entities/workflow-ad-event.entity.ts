// src/shared/workflow-logs/entities/workflow-ad-event.entity.ts
import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { AdEventType, AdEventResult } from "../types/enums/workflow-log.enums";

@Entity({ name: "workflow_ad_events" })
@Index("idx_wf_ad_batch_account", ["batchId", "workflowAccountRunId"])
@Index("idx_wf_ad_adId", ["adId"])
@Index("idx_wf_ad_eventAt", ["eventAt"])
@Index("idx_wf_ad_type_result", ["eventType", "result"])
export class WorkflowAdEvent {
  @PrimaryGeneratedColumn({ type: "bigint" })
  id: number;

  @Column({ type: "bigint" })
  batchId: number;

  @Column({ type: "bigint" })
  workflowRunId: number;

  @Column({ type: "bigint" })
  workflowAccountRunId: number;

  @Column({ type: "varchar", length: 64 })
  adId: string;

  @Column({ type: "enum", enum: AdEventType })
  eventType: AdEventType;

  @Column({ type: "enum", enum: AdEventResult, default: AdEventResult.OK })
  result: AdEventResult;

  @Column({ type: "varchar", length: 128, nullable: true })
  reason?: string;

  @Column({ type: "varchar", length: 64, nullable: true })
  ruleId?: string;

  @Column({ type: "json", nullable: true })
  data?: Record<string, any>;

  @Column({ type: "timestamptz", precision: 6 })
  eventAt: Date;
}
