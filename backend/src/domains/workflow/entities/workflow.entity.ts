import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";
import { WorkflowNode } from "../types";
import { ScheduleType } from "../types/enums";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("workflows")
export class Workflow extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  // Người tạo
  @Column({ name: "created_by" })
  createdBy: number;

  // Người sửa lần cuối
  @Column({ nullable: true, name: "updated_by" })
  updatedBy: number;

  @Column({ type: "varchar", length: 255, name: "name" })
  name: string;

  @Column({
    type: "varchar",
    length: 255,
    nullable: true,
    name: "repeat_job_key",
  })
  repeatJobKey: string;

  @Column({ default: false, name: "is_running" })
  isRunning: boolean;

  // Loại schedule (DAILY, WEEKLY, ...)
  @Column({
    type: "enum",
    enum: ScheduleType,
    default: ScheduleType.RUN_IMMEDIATELY,
    name: "schedule_type",
  })
  scheduleType: ScheduleType;

  // Thời gian (mm * * * *) khi schedule != RUN_IMMEDIATELY
  @Column({ type: "varchar", length: 15, nullable: true, name: "time" })
  time: string | null;

  @Column({ type: "json", name: "nodes" })
  nodes: WorkflowNode[];

  @Column({ type: "json", name: "edges" })
  edges: any;

  @Column({ type: "json", nullable: true, name: "metadata" })
  metadata: any;
}
