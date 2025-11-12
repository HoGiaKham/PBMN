import { User } from "src/domains/users/entities/user.entity";
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { ColumnDef } from "./column.entity";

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
export class TableConfig {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 160 })
  name: string;

  @Column({ type: "bigint", nullable: true })
  ownerId: number | null;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: "SET NULL",
    onUpdate: "CASCADE",
  })
  @JoinColumn({ name: "ownerId" })
  owner?: User | null;

  @Column({
    type: "enum",
    enum: TableConfigScope,
    default: TableConfigScope.USER,
  })
  scope: TableConfigScope;

  @Column({ type: "json" })
  columns: SettingColumnConfig[];

  @Column()
  source: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
