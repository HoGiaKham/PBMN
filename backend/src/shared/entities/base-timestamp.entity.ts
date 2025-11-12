import { CreateDateColumn, UpdateDateColumn } from "typeorm";

/**
 * Provides auditable timestamp columns shared across entities.
 */
export abstract class BaseTimestampEntity {
  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updatedAt: Date;
}
