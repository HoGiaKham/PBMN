import { User } from "src/domains/users/domain/entities/user.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { ColumnDef } from "./column.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

export enum TableConfigScope {
  USER = "user",
  GLOBAL = "global",
}

export interface SettingColumnConfig {
  columnId: string;
  orderIndex: number;
  width?: number;
  meta?: ColumnDef | null;
}

@Entity("table_config")
@Index(["ownerId", "name", "scope"], { unique: true })
export class TableConfig extends BaseSnowflakeEntity {
  @Column({ type: "varchar", length: 160, name: "name" })
  name: string;

  @Column({ type: "uuid", nullable: true, name: "owner_id" })
  ownerId: string | null;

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

