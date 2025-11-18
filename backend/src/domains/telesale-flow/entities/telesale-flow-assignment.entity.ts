import {
  Column,
  Entity,
  OneToMany,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesaleFlowAssignmentChannelEntity } from "./telesale-flow-assignment-channel.entity";
import { TelesaleFlowAssignmentGroupEntity } from "./telesale-flow-assignment-group.entity";
import { TelesaleFlowAssignmentUserEntity } from "./telesale-flow-assignment-user.entity";

interface FlowUserSnapshot {
  userId: string;
  fullName?: string | null;
  username?: string | null;
  groupIds: string[];
  isActive?: boolean;
}

export interface FlowInitialStatusConfig {
  defaultStatusId?: string | null;
  existingCustomerStatusId?: string | null;
  newCustomerStatusId?: string | null;
}

@Entity("telesale_flow_assignment")
export class TelesaleFlowAssignmentEntity extends BaseSnowflakeEntity {
  @Column({ length: 150 })
  name: string;

  @Column({ type: "text", nullable: true })
  description?: string;

  @Column({ type: "uuid", nullable: true, name: "account_id" })
  accountId?: string;

  @Column({ default: true, name: "is_active" })
  isActive: boolean;

  @Column({
    type: "jsonb",
    name: "assigned_user_ids",
    default: () => "'[]'::jsonb",
  })
  assignedUserIds: string[];

  @Column({
    type: "jsonb",
    name: "available_users_snapshot",
    default: () => "'[]'::jsonb",
  })
  availableUsersSnapshot: FlowUserSnapshot[];

  @Column({
    type: "jsonb",
    name: "metadata",
    nullable: true,
  })
  metadata?: Record<string, any>;

  @Column({
    type: "jsonb",
    name: "initial_status_config",
    nullable: true,
  })
  initialStatusConfig?: FlowInitialStatusConfig | null;

  @OneToMany(
    () => TelesaleFlowAssignmentChannelEntity,
    (channel) => channel.flow,
    { cascade: true },
  )
  channels: TelesaleFlowAssignmentChannelEntity[];

  @OneToMany(
    () => TelesaleFlowAssignmentGroupEntity,
    (group) => group.flow,
    { cascade: true },
  )
  groups: TelesaleFlowAssignmentGroupEntity[];

  @OneToMany(
    () => TelesaleFlowAssignmentUserEntity,
    (userSetting) => userSetting.flow,
  )
  userSettings: TelesaleFlowAssignmentUserEntity[];
}

export type { FlowUserSnapshot };

