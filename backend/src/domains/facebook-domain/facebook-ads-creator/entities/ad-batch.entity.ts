import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  OneToMany,
  Index,
} from "typeorm";
import { AdJob } from "./ad-job.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

export type BatchStatus =
  | "pending"
  | "running"
  | "partial_failed"
  | "failed"
  | "succeeded";

@Entity({ name: "ad_batches" })
@Index("IDX_ad_batches_user_status", ["userId", "status"])
export class AdBatch extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int", name: "user_id" })
  userId: number;

  @Column({ type: "varchar", length: 20, default: "pending", name: "status" })
  status: BatchStatus;

  @Column({ type: "int", default: 0, name: "total" })
  total: number;

  @Column({ type: "int", default: 0, name: "done" })
  done: number;

  @Column({ type: "int", default: 0, name: "failed" })
  failed: number;

  @OneToMany(() => AdJob, (job) => job.batch, { cascade: false })
  jobs: AdJob[];
}
