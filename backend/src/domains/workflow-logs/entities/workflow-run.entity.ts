// src/shared/workflow-logs/entities/workflow-run.entity.ts
import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { WorkflowRunStatus } from "../types/enums/workflow-log.enums";

@Entity({ name: "workflow_runs" })
@Index("idx_wf_runs_batch_workflow", ["batchId", "workflowId", "workflowName"])
export class WorkflowRun {
  @PrimaryGeneratedColumn({ type: "bigint" })
  id: number;

  @Column({ type: "bigint", name: "batch_id" })
  batchId: number;

  @Column({ type: "bigint", name: "workflow_id" })
  workflowId: number;

  @Column({ type: "varchar", length: 80, name: "workflow_name" })
  workflowName: string;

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
    enum: WorkflowRunStatus,
    default: WorkflowRunStatus.RUNNING,
    name: "status",
  })
  status: WorkflowRunStatus;

  @Column({ type: "json", nullable: true, name: "meta" })
  meta?: Record<string, any>;
}
