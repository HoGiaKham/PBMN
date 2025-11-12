import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { ColumnFormat, DataSource } from "../enums";
import { ColumnGroup } from "./column-group.entity";

@Entity("column_def")
@Index("idx_column_def_key", ["key"])
@Index("idx_column_def_enable_flags", ["enable", "enableWorkflow"])
export class ColumnDef {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 128 })
  key: string;

  @Column({ type: "varchar", length: 160 })
  label: string;

  @Column({ type: "varchar", length: 300, nullable: true })
  description?: string;

  @Column({ type: "enum", enum: ColumnFormat })
  format: ColumnFormat;

  @Column({ type: "json" })
  sources: DataSource[];

  @Column({ type: "json", nullable: true })
  keys: string[];

  @Column({ type: "int", default: 120 })
  defaultWidth: number;

  @Column({ default: true })
  enable: boolean;

  @Column({ default: false })
  enableWorkflow: boolean;

  @ManyToOne(() => ColumnGroup, (g) => g.columns, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  group: ColumnGroup;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
