import {
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  OneToMany,
  Index,
} from "typeorm";
import { AdBatch } from "./ad-batch.entity";
import { AdJobLog } from "./ad-job-log.entity";

export type JobStatus =
  | "pending"
  | "running"
  | "retrying"
  | "failed"
  | "succeeded";

@Entity({ name: "ad_jobs" })
@Index("IDX_ad_jobs_batch", ["batchId"])
@Index("IDX_ad_jobs_status", ["status"])
export class AdJob {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  batchId: number;

  @ManyToOne(() => AdBatch, (batch) => batch.jobs, { onDelete: "CASCADE" })
  batch: AdBatch;

  @Column({ type: "int" })
  uploadFileId: number;

  // payload cấu hình quảng cáo (title, content, scheduling, targeting, budget, pageId, accountId, ...)
  @Column({ type: "json" })
  payload: Record<string, any>;

  // kết quả từng bước: fb asset id, campaignId, adsetId, creativeId, adId...
  @Column({ type: "json", nullable: true })
  result?: Record<string, any> | null;

  @Column({ type: "varchar", length: 20, default: "pending" })
  status: JobStatus;

  @Column({ type: "int", default: 0 })
  attempts: number;

  @Column({ type: "int", default: 5 })
  maxAttempts: number;

  @Column({ type: "varchar", length: 1000, nullable: true })
  errorMessage?: string | null;

  @OneToMany(() => AdJobLog, (log) => log.job, { cascade: true })
  logs: AdJobLog[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
