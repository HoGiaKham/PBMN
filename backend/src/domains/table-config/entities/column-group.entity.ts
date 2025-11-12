import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { ColumnGroupCode } from "../enums";
import { ColumnDef } from "./column.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("column_group")
export class ColumnGroup extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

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
