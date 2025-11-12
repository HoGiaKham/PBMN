// src/shared/workflow-logs/entities/workflow-batch.entity.ts
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";
import {
  DB_DEFAULT_NOW,
  DB_DEFAULT_TODAY,
} from "src/infrastructure/database/database.constants";

@Entity({ name: "workflow_batches" })
@Index("idx_wf_batches_business_date", ["businessDate"])
@Index("uq_wf_batches_batch_key", ["batchKey"], { unique: true })
export class WorkflowBatch {
  @PrimaryGeneratedColumn({ type: "bigint" })
  id: number;

  // yyyy-mm-dd theo "ngày nghiệp vụ"
  @Column({
    type: "date",
    name: "business_date",
    default: DB_DEFAULT_TODAY,
  })
  businessDate: string;

  // cửa sổ 10 phút: start/end
  @Column({
    type: "timestamptz",
    precision: 6,
    name: "window_start",
    default: DB_DEFAULT_NOW,
  })
  windowStart: Date;

  @Column({
    type: "timestamptz",
    precision: 6,
    name: "window_end",
    default: DB_DEFAULT_NOW,
  })
  windowEnd: Date;

  // ví dụ: 2025-09-08_10:00 (UTC hoặc theo TZ bạn chọn)
  @Column({ type: "varchar", length: 32, name: "batch_key", nullable: true })
  batchKey: string;

  @CreateDateColumn({
    type: "timestamptz",
    precision: 6,
    name: "created_at",
  })
  createdAt: Date;
}
