import { Column, Entity, Index, OneToMany } from "typeorm";
import { ColumnGroupCode } from "../../application/enums";
import { ColumnDef } from "./column.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("column_group")
export class ColumnGroup extends BaseSnowflakeEntity {
  @Index({ unique: true })
  @Column({ type: "enum", enum: ColumnGroupCode, name: "code" })
  code: ColumnGroupCode;

  @Column({ type: "varchar", length: 120, name: "name" })
  name: string;

  @Column({ type: "int", default: 0, name: "sort_order" })
  sortOrder: number;

  @OneToMany(() => ColumnDef, (col) => col.group)
  columns: ColumnDef[];
}
