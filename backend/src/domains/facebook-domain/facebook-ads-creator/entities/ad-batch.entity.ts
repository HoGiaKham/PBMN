import {
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  OneToMany,
  Index,
} from "typeorm";
import { AdJob } from "./ad-job.entity";

export type BatchStatus =
  | "pending"
  | "running"
  | "partial_failed"
  | "failed"
  | "succeeded";

@Entity({ name: "ad_batches" })
@Index("IDX_ad_batches_user_status", ["userId", "status"])
export class AdBatch {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  userId: number;

  @Column({ type: "varchar", length: 20, default: "pending" })
  status: BatchStatus;

  @Column({ type: "int", default: 0 })
  total: number;

  @Column({ type: "int", default: 0 })
  done: number;

  @Column({ type: "int", default: 0 })
  failed: number;

  @OneToMany(() => AdJob, (job) => job.batch, { cascade: false })
  jobs: AdJob[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
