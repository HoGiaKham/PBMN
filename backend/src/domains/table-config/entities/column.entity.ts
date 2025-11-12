import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { ColumnFormat, DataSource } from "../enums";
import { ColumnGroup } from "./column-group.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("column_def")
@Index("idx_column_def_key", ["key"])
@Index("idx_column_def_enable_flags", ["enable", "enableWorkflow"])
export class ColumnDef extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 128, name: "key" })
  key: string;

  @Column({ type: "varchar", length: 160, name: "label" })
  label: string;

  @Column({ type: "varchar", length: 300, nullable: true, name: "description" })
  description?: string;

  @Column({ type: "enum", enum: ColumnFormat, name: "format" })
  format: ColumnFormat;

  @Column({ type: "json", name: "sources" })
  sources: DataSource[];

  @Column({ type: "json", nullable: true, name: "keys" })
  keys: string[];

  @Column({ type: "int", default: 120, name: "default_width" })
  defaultWidth: number;

  @Column({ default: true, name: "enable" })
  enable: boolean;

  @Column({ default: false, name: "enable_workflow" })
  enableWorkflow: boolean;

  @ManyToOne(() => ColumnGroup, (g) => g.columns, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "group_id" })
  group: ColumnGroup;
}
