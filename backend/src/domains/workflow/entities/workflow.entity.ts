import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { WorkflowNode } from "../types";
import { ScheduleType } from "../types/enums";

@Entity("workflows")
export class Workflow {
  @PrimaryGeneratedColumn()
  id: number;

  // Người tạo
  @Column()
  createdBy: number;

  // Người sửa lần cuối
  @Column({ nullable: true })
  updatedBy: number;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "varchar", length: 255, nullable: true, unique: true })
  jobId: string;

  @Column({ type: "varchar", length: 255, nullable: true, unique: true })
  repeatJobKey: string;

  @Column({ default: false })
  isRunning: boolean;

  // Loại schedule (DAILY, WEEKLY, ...)
  @Column({
    type: "enum",
    enum: ScheduleType,
    default: ScheduleType.RUN_IMMEDIATELY,
  })
  scheduleType: ScheduleType;

  // Thời gian (mm * * * *) khi schedule != RUN_IMMEDIATELY
  @Column({ type: "varchar", length: 15, nullable: true })
  time: string | null;

  @Column({ type: "json" })
  nodes: WorkflowNode[];

  @Column({ type: "json" })
  edges: any;

  @Column({ type: "json", nullable: true })
  metadata: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
