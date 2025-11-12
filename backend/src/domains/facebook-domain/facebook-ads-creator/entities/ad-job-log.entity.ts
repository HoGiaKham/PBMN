import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Index,
  JoinColumn,
} from "typeorm";
import { AdJob } from "./ad-job.entity";

export type LogStatus = "info" | "success" | "error";

@Entity({ name: "ad_job_logs" })
@Index("IDX_ad_job_logs_job", ["jobId"])
export class AdJobLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int", name: "job_id" })
  jobId: number;

  @ManyToOne(() => AdJob, (job) => job.logs, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id" })
  job: AdJob;

  // ví dụ: UPLOAD_ASSET | CREATE_CAMPAIGN | CREATE_ADSET | CREATE_CREATIVE | CREATE_AD | PIPELINE
  @Column({ type: "varchar", length: 50, name: "step" })
  step: string;

  @Column({ type: "varchar", length: 10, default: "info", name: "status" })
  status: LogStatus;

  @Column({ type: "text", name: "message" })
  message: string;

  @Column({ type: "json", nullable: true, name: "meta" })
  meta?: Record<string, any> | null;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;
}
