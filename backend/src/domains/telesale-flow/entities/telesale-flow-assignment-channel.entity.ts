import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesaleFlowAssignmentEntity } from "./telesale-flow-assignment.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";

@Entity("telesale_flow_assignment_channel")
@Index("IDX_telesale_flow_assignment_unique_channel", ["channelId"], {
  unique: true,
})
export class TelesaleFlowAssignmentChannelEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "flow_id" })
  flowId: string;

  @Column({ type: "uuid", name: "channel_id" })
  channelId: string;

  @ManyToOne(
    () => TelesaleFlowAssignmentEntity,
    (flow) => flow.channels,
    { onDelete: "CASCADE" },
  )
  @JoinColumn({ name: "flow_id" })
  flow: TelesaleFlowAssignmentEntity;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;
}

