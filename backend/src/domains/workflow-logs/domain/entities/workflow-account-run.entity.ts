// src/shared/workflow-logs/entities/workflow-account-run.entity.ts
import { Column, Entity, Index } from "typeorm";
import { WorkflowAccountRunStatus } from "../../application/enums/workflow-log.enums";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity({ name: "workflow_account_runs" })
@Index("idx_wf_acc_comp", ["batchId", "workflowRunId", "provider", "accountId"])
export class WorkflowAccountRun extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "batch_id" })
  batchId: string;

  @Column({ type: "uuid", name: "workflow_run_id" })
  workflowRunId: string;

  @Column({ type: "varchar", length: 24, name: "provider" })
  provider: string; // ví dụ: 'facebook'

  @Column({ type: "varchar", length: 128, name: "account_id" })
  accountId: string;

  @Column({ type: "timestamptz", precision: 6, name: "started_at" })
  startedAt: Date;

  @Column({
    type: "timestamptz",
    precision: 6,
    nullable: true,
    name: "finished_at",
  })
  finishedAt?: Date;

  @Column({
    type: "enum",
    enum: WorkflowAccountRunStatus,
    default: WorkflowAccountRunStatus.RUNNING,
    name: "status",
  })
  status: WorkflowAccountRunStatus;

  @Column({ type: "json", nullable: true, name: "meta" })
  meta?: Record<string, any>;
}
