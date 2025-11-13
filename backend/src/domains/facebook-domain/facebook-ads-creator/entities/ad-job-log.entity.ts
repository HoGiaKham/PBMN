import { Column, Entity, ManyToOne, Index, JoinColumn } from "typeorm";
import { AdJob } from "./ad-job.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

export type LogStatus = "info" | "success" | "error";

@Entity({ name: "ad_job_logs" })
@Index("IDX_ad_job_logs_job", ["jobId"])
export class AdJobLog extends BaseSnowflakeEntity {
  @Column({ type: "bigint", name: "job_id" })
  jobId: string;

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

  // createdAt & updatedAt inherited from BaseSnowflakeEntity
}
