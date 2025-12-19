// src/shared/workflow-logs/entities/workflow-run.entity.ts
import { Column, Entity, Index } from "typeorm";
import { WorkflowRunStatus } from "../../application/enums/workflow-log.enums";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity({ name: "workflow_runs" })
@Index("idx_wf_runs_batch_workflow", ["batchId", "workflowId", "workflowName"])
export class WorkflowRun extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "batch_id" })
  batchId: string;

  @Column({ type: "uuid", name: "workflow_id" })
  workflowId: string;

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
