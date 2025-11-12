import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  Index,
} from "typeorm";
import { AdJob } from "./ad-job.entity";

export type LogStatus = "info" | "success" | "error";

@Entity({ name: "ad_job_logs" })
@Index("IDX_ad_job_logs_job", ["jobId"])
export class AdJobLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  jobId: number;

  @ManyToOne(() => AdJob, (job) => job.logs, { onDelete: "CASCADE" })
  job: AdJob;

  // ví dụ: UPLOAD_ASSET | CREATE_CAMPAIGN | CREATE_ADSET | CREATE_CREATIVE | CREATE_AD | PIPELINE
  @Column({ type: "varchar", length: 50 })
  step: string;

  @Column({ type: "varchar", length: 10, default: "info" })
  status: LogStatus;

  @Column({ type: "text" })
  message: string;

  @Column({ type: "json", nullable: true })
  meta?: Record<string, any> | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
