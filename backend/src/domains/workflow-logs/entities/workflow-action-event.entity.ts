// src/shared/workflow-logs/entities/workflow-action-event.entity.ts
import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { ActionEventResult } from "../types/enums/workflow-log.enums";

@Entity({ name: "workflow_action_events" })
@Index("idx_wf_action_batch_account", ["batchId", "workflowAccountRunId"])
@Index("idx_wf_action_adId", ["adId"])
@Index("idx_wf_action_actionAt", ["actionAt"])
@Index("idx_wf_action_action", ["action"])
export class WorkflowActionEvent {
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

  @Column({ type: "varchar", length: 64 })
  action: string;

  @Column({
    type: "enum",
    enum: ActionEventResult,
    default: ActionEventResult.SUCCESS,
  })
  result: ActionEventResult;

  @Column({ type: "varchar", length: 128, nullable: true })
  reason?: string;

  @Column({ type: "json", nullable: true })
  data?: Record<string, any>;

  @Column({ type: "timestamptz", precision: 6 })
  actionAt: Date;
}
