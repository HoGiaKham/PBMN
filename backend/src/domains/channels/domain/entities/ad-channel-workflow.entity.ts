import { Workflow } from "src/domains/workflow/domain/entities/workflow.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { AdChannel } from "./ad-channel.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("ad_channel_workflows")
@Unique("UQ_ad_channel_workflows_ad_channel_id_workflow_id_user_id", [
  "adChannel",
  "workflow",
  "userId",
])
export class AdChannelWorkflow extends BaseSnowflakeEntity {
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
  @Column({ type: "uuid", name: "user_id" })
  @Index("IDX_ad_channel_workflows_user_id")
  userId: string;
}
