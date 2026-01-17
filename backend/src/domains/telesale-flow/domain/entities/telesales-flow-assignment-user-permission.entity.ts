import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesalesFlowAssignmentEntity } from "./telesales-flow-assignment.entity";
import { User } from "src/domains/users/domain/entities/user.entity";

/**
 * Entity cho cấu hình permissions của user trong flow
 * Hỗ trợ các permission như canManageOrders và có thể mở rộng thêm các permission khác
 */
@Entity("telesales_flow_assignment_user_permission")
@Index("uq_telesales_flow_assignment_user_permission", ["flowId", "userId"], {
  unique: true,
})
export class TelesalesFlowAssignmentUserPermissionEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "flow_id" })
  flowId: string;

  @ManyToOne(() => TelesalesFlowAssignmentEntity, (flow) => flow.userPermissions, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "flow_id" })
  flow: TelesalesFlowAssignmentEntity;

  @Column({ type: "uuid", name: "user_id" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "boolean", name: "can_manage_orders", default: false })
  canManageOrders: boolean;

  @Column({ type: "uuid", name: "created_by", nullable: true })
  createdBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  createdByUser?: User | null;

  @Column({ type: "uuid", name: "updated_by", nullable: true })
  updatedBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updated_by" })
  updatedByUser?: User | null;
}
