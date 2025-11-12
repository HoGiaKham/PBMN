// src/shared/workflow-logs/entities/workflow-account-run.entity.ts
import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { WorkflowAccountRunStatus } from "../types/enums/workflow-log.enums";

@Entity({ name: "workflow_account_runs" })
@Index("idx_wf_acc_comp", ["batchId", "workflowRunId", "provider", "accountId"])
export class WorkflowAccountRun {
  @PrimaryGeneratedColumn({ type: "bigint" })
  id: number;

  @Column({ type: "bigint" })
  batchId: number;

  @Column({ type: "bigint" })
  workflowRunId: number;

  @Column({ type: "varchar", length: 24 })
  provider: string; // ví dụ: 'facebook'

  @Column({ type: "varchar", length: 128 })
  accountId: string;

  @Column({ type: "timestamptz", precision: 6 })
  startedAt: Date;

  @Column({ type: "timestamptz", precision: 6, nullable: true })
  finishedAt?: Date;

  @Column({
    type: "enum",
    enum: WorkflowAccountRunStatus,
    default: WorkflowAccountRunStatus.RUNNING,
  })
  status: WorkflowAccountRunStatus;

  @Column({ type: "json", nullable: true })
  meta?: Record<string, any>;
}
