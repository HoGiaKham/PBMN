// src/shared/workflow-logs/entities/workflow-batch.entity.ts
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";

@Entity({ name: "workflow_batches" })
@Index("idx_wf_batches_businessDate", ["businessDate"])
@Index("uq_wf_batches_batchKey", ["batchKey"], { unique: true })
export class WorkflowBatch {
  @PrimaryGeneratedColumn({ type: "bigint" })
  id: number;

  // yyyy-mm-dd theo "ngày nghiệp vụ"
  @Column({ type: "date" })
  businessDate: string;

  // cửa sổ 10 phút: start/end
  @Column({ type: "timestamptz", precision: 6 })
  windowStart: Date;

  @Column({ type: "timestamptz", precision: 6 })
  windowEnd: Date;

  // ví dụ: 2025-09-08_10:00 (UTC hoặc theo TZ bạn chọn)
  @Column({ type: "varchar", length: 32 })
  batchKey: string;

  @CreateDateColumn({ type: "timestamptz", precision: 6 })
  createdAt: Date;
}
