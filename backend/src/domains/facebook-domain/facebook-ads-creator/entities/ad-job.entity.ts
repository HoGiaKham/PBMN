import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { JobStatus } from "../types/job-log.types";
import { AdBatch } from "./ad-batch.entity";
import { AdJobLog } from "./ad-job-log.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity({ name: "ad_jobs" })
@Index("IDX_ad_jobs_batch", ["batchId"])
@Index("IDX_ad_jobs_status", ["status"])
export class AdJob extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int", name: "batch_id" })
  batchId: number;

  @ManyToOne(() => AdBatch, (batch) => batch.jobs, { onDelete: "CASCADE" })
  @JoinColumn({ name: "batch_id" })
  batch: AdBatch;

  // payload cấu hình quảng cáo (title, content, scheduling, targeting, budget, pageId, accountId, ...)
  @Column({ type: "json", name: "payload" })
  payload: Record<string, any>;

  // kết quả từng bước: fb asset id, campaignId, adsetId, creativeId, adId...
  @Column({ type: "json", nullable: true, name: "result" })
  result?: Record<string, any> | null;

  @Column({ type: "varchar", length: 20, default: "pending", name: "status" })
  status: JobStatus;

  @Column({ type: "int", default: 0, name: "attempts" })
  attempts: number;

  @Column({ type: "int", default: 5, name: "max_attempts" })
  maxAttempts: number;

  @Column({
    type: "varchar",
    length: 1000,
    nullable: true,
    name: "error_message",
  })
  errorMessage?: string | null;

  @OneToMany(() => AdJobLog, (log) => log.job, { cascade: true })
  logs: AdJobLog[];
}
