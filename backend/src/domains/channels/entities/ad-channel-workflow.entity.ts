import { Workflow } from "src/domains/workflow/entities/workflow.entity";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { AdChannel } from "./ad-channel.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("ad_channel_workflows")
@Unique("UQ_ad_channel_workflows_ad_channel_id_workflow_id_user_id", [
  "adChannel",
  "workflow",
  "userId",
])
export class AdChannelWorkflow extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  // FK: ad_channel_id
  @ManyToOne(() => AdChannel, { onDelete: "CASCADE" })
  @Index("IDX_ad_channel_workflows_ad_channel_id")
  @JoinColumn({ name: "ad_channel_id" })
  adChannel: AdChannel;

  // FK: workflow_id
  @ManyToOne(() => Workflow, { onDelete: "CASCADE" })
  @Index("IDX_ad_channel_workflows_workflow_id")
  @JoinColumn({ name: "workflow_id" })
  workflow: Workflow;

  // user_id
  @Column({ name: "user_id" })
  @Index("IDX_ad_channel_workflows_user_id")
  userId: number;
}
