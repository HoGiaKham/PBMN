import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { ColumnGroupCode } from "../enums";
import { ColumnDef } from "./column.entity";

@Entity("column_group")
export class ColumnGroup {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ type: "enum", enum: ColumnGroupCode })
  code: ColumnGroupCode;

  @Column({ type: "varchar", length: 120 })
  name: string;

  @Column({ type: "int", default: 0 })
  sortOrder: number;

  @OneToMany(() => ColumnDef, (col) => col.group)
  columns: ColumnDef[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
