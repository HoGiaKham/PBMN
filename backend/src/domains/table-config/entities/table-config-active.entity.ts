import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { TableConfigSource } from "../enums/table-config-context.enum";
import { TableConfig } from "./table-config.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("table_config_active")
@Index(["userId", "source"], { unique: true })
export class TableConfigActive extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "bigint", name: "user_id" })
  userId: number;

  @Column({ type: "enum", enum: TableConfigSource, name: "source" })
  source: TableConfigSource;

  @Column({ type: "int", name: "config_id" })
  configId: number;

  @ManyToOne(() => TableConfig, { onDelete: "CASCADE" })
  @JoinColumn({ name: "config_id" })
  config: TableConfig;
}
