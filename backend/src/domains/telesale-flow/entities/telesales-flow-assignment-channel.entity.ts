import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesalesFlowAssignmentEntity } from "./telesales-flow-assignment.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";

@Entity("telesales_flow_assignment_channel")
@Index("IDX_telesales_flow_assignment_unique_channel", ["channelId"], {
  unique: true,
})
export class TelesalesFlowAssignmentChannelEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "flow_id" })
  flowId: string;

  @Column({ type: "uuid", name: "channel_id" })
  channelId: string;

  @ManyToOne(
    () => TelesalesFlowAssignmentEntity,
    (flow) => flow.channels,
    { onDelete: "CASCADE" },
  )
  @JoinColumn({ name: "flow_id" })
  flow: TelesalesFlowAssignmentEntity;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;
}

