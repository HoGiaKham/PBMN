// src/shared/workflow-logs/entities/workflow-action-event.entity.ts
import { Column, Entity, Index } from "typeorm";
import { ActionEventResult } from "../../application/enums/workflow-log.enums";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity({ name: "workflow_action_events" })
@Index("idx_wf_action_batch_account", ["batchId", "workflowAccountRunId"])
@Index("idx_wf_action_adId", ["adId"])
@Index("idx_wf_action_actionAt", ["actionAt"])
@Index("idx_wf_action_action", ["action"])
export class WorkflowActionEvent extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "batch_id" })
  batchId: string;

  @Column({ type: "uuid", name: "workflow_run_id" })
  workflowRunId: string;

  @Column({ type: "uuid", name: "workflow_account_run_id" })
  workflowAccountRunId: string;

  @Column({ type: "varchar", length: 64, name: "ad_id" })
  adId: string;

  @Column({ type: "varchar", length: 64, name: "action" })
  action: string;

  @Column({
    type: "enum",
    enum: ActionEventResult,
    default: ActionEventResult.SUCCESS,
    name: "result",
  })
  result: ActionEventResult;

  @Column({ type: "varchar", length: 128, nullable: true, name: "reason" })
  reason?: string;

  @Column({ type: "json", nullable: true, name: "data" })
  data?: Record<string, any>;

  @Column({ type: "timestamptz", precision: 6, name: "action_at" })
  actionAt: Date;
}
