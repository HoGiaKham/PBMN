// src/shared/workflow-logs/entities/workflow-account-run.entity.ts
import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { WorkflowAccountRunStatus } from "../types/enums/workflow-log.enums";

@Entity({ name: "workflow_account_runs" })
@Index("idx_wf_acc_comp", ["batchId", "workflowRunId", "provider", "accountId"])
export class WorkflowAccountRun {
  @PrimaryGeneratedColumn({ type: "bigint" })
  id: number;

  @Column({ type: "bigint", name: "batch_id" })
  batchId: number;

  @Column({ type: "bigint", name: "workflow_run_id" })
  workflowRunId: number;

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
