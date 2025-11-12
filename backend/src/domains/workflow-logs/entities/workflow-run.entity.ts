// src/shared/workflow-logs/entities/workflow-run.entity.ts
import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { WorkflowRunStatus } from "../types/enums/workflow-log.enums";

@Entity({ name: "workflow_runs" })
@Index("idx_wf_runs_batch_workflow", ["batchId", "workflowId", "workflowName"])
export class WorkflowRun {
  @PrimaryGeneratedColumn({ type: "bigint" })
  id: number;

  @Column({ type: "bigint" })
  batchId: number;

  @Column({ type: "bigint" })
  workflowId: number;

  @Column({ type: "varchar", length: 80 })
  workflowName: string;

  @Column({ type: "timestamptz", precision: 6 })
  startedAt: Date;

  @Column({ type: "timestamptz", precision: 6, nullable: true })
  finishedAt?: Date;

  @Column({
    type: "enum",
    enum: WorkflowRunStatus,
    default: WorkflowRunStatus.RUNNING,
  })
  status: WorkflowRunStatus;

  @Column({ type: "json", nullable: true })
  meta?: Record<string, any>;
}
