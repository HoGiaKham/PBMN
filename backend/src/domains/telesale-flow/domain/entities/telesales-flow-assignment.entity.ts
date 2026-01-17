import { Column, Entity, OneToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesalesFlowAssignmentChannelEntity } from "./telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "./telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "./telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentUserPermissionEntity } from "./telesales-flow-assignment-user-permission.entity";
import { TelesalesFlowAssignmentProductEntity } from "./telesales-flow-assignment-product.entity";
import { UserGroupType } from "src/shared/enums/user-group.enums";

export interface FlowInitialStatusItem {
  statusId: string;
  groupTypes?: UserGroupType[];
}

export interface FlowInitialStatusConfig {
  default?: FlowInitialStatusItem | null;
  existingCustomer?: FlowInitialStatusItem | null;
  newCustomer?: FlowInitialStatusItem | null;
}

@Entity("telesales_flow_assignment")
export class TelesalesFlowAssignmentEntity extends BaseSnowflakeEntity {
  @Column({ length: 150 })
  name: string;

  @Column({ type: "text", nullable: true })
  description?: string;

  @Column({ type: "varchar", length: 100, name: "source_code" })
  sourceCode: string;

  @Column({ default: true, name: "is_active" })
  isActive: boolean;

  /**
   * Danh sách user IDs có thể nhận task (để truy vấn nhanh)
   * Chỉ chứa users có isEnabled = true VÀ canReceiveTasks = true
   * Được sync tự động từ TelesalesFlowAssignmentUserEntity
   */
  @Column({
    type: "jsonb",
    name: "assigned_user_ids",
    default: [],
  })
  assignedUserIds: string[];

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
    () => TelesalesFlowAssignmentChannelEntity,
    (channel) => channel.flow,
    { cascade: true },
  )
  channels: TelesalesFlowAssignmentChannelEntity[];

  @OneToMany(() => TelesalesFlowAssignmentGroupEntity, (group) => group.flow, {
    cascade: true,
  })
  groups: TelesalesFlowAssignmentGroupEntity[];

  @OneToMany(
    () => TelesalesFlowAssignmentUserEntity,
    (userSetting) => userSetting.flow,
  )
  userSettings: TelesalesFlowAssignmentUserEntity[];

  @OneToMany(
    () => TelesalesFlowAssignmentProductEntity,
    (product) => product.flow,
    { cascade: true },
  )
  products: TelesalesFlowAssignmentProductEntity[];

  @OneToMany(
    () => TelesalesFlowAssignmentUserPermissionEntity,
    (userPermission) => userPermission.flow,
    { cascade: true },
  )
  userPermissions: TelesalesFlowAssignmentUserPermissionEntity[];
}
