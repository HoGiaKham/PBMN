import { User } from "src/domains/users/entities/user.entity";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { ColumnDef } from "./column.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

export enum TableConfigScope {
  USER = "user",
  GLOBAL = "global",
}

export interface SettingColumnConfig {
  columnId: number;
  orderIndex: number;
  width?: number;
  meta?: ColumnDef | null;
}

@Entity("table_config")
@Index(["ownerId", "name", "scope"], { unique: true })
export class TableConfig extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 160, name: "name" })
  name: string;

  @Column({ type: "bigint", nullable: true, name: "owner_id" })
  ownerId: number | null;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: "SET NULL",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "owner_id" })
  owner?: User | null;

  @Column({
    type: "enum",
    enum: TableConfigScope,
    default: TableConfigScope.USER,
    name: "scope",
  })
  scope: TableConfigScope;

  @Column({ type: "json", name: "columns" })
  columns: SettingColumnConfig[];

  @Column({ name: "source" })
  source: string;
}
