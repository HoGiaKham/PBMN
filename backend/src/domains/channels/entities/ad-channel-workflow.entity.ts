import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
} from "typeorm";
import { AdChannel } from "./ad-channel.entity";
import { Workflow } from "src/domains/workflow/entities/workflow.entity";

@Entity("ad_channel_workflows")
@Unique("UQ_ad_channel_workflows_ad_channel_id_workflow_id_user_id", [
  "adChannel",
  "workflow",
  "userId",
])
export class AdChannelWorkflow {
  @PrimaryGeneratedColumn()
  id: number;

  // FK: ad_channel_id
  @ManyToOne(() => AdChannel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ad_channel_id" })
  @Index("IDX_ad_channel_workflows_ad_channel_id")
  adChannel: AdChannel;

  // FK: workflow_id
  @ManyToOne(() => Workflow, { onDelete: "CASCADE" })
  @JoinColumn({ name: "workflow_id" })
  @Index("IDX_ad_channel_workflows_workflow_id")
  workflow: Workflow;

  // user_id
  @Column({ name: "user_id" })
  @Index("IDX_ad_channel_workflows_user_id")
  userId: number;

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
