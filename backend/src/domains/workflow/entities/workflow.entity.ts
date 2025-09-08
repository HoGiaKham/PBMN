import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { WorkflowNode } from "../types";

@Entity("workflows")
export class Workflow {
  @PrimaryGeneratedColumn()
  id: number;

  // Người tạo
  @Column()
  createdBy: number;

  // Người sửa lần cuối
  @Column({ nullable: true })
  updatedBy: number;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ default: false })
  isRunning: boolean;

  @Column({ type: "json" })
  nodes: WorkflowNode[];

  @Column({ type: "json" })
  edges: any;

  @Column({ type: "json", nullable: true })
  metadata: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
