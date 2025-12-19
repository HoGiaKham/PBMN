import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesalesFlowAssignmentEntity } from "./telesales-flow-assignment.entity";
import { User } from "src/domains/users/domain/entities/user.entity";

@Entity("telesales_flow_assignment_user")
@Index("uq_telesales_flow_assignment_user", ["flowId", "userId"], {
  unique: true,
})
export class TelesalesFlowAssignmentUserEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "flow_id" })
  flowId: string;

  @ManyToOne(() => TelesalesFlowAssignmentEntity, (flow) => flow.userSettings, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "flow_id" })
  flow: TelesalesFlowAssignmentEntity;

  @Column({ type: "uuid", name: "user_id" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  /**
   * Trạng thái user còn trong flow hay không (tạm thời disable)
   * - true: User đang tham gia flow
   * - false: User tạm thời không tham gia flow (ví dụ: nghỉ phép)
   */
  @Column({ type: "boolean", name: "is_enabled", default: true })
  isEnabled: boolean;

  /**
   * User có thể nhận task không
   * - Để nhận task: phải isEnabled = true VÀ canReceiveTasks = true
   */
  @Column({ type: "boolean", name: "can_receive_tasks", default: true })
  canReceiveTasks: boolean;

  /**
   * User có thể quản lý task không (dành cho lead/manager)
   * - Để quản lý task: phải isEnabled = true VÀ canManageTasks = true
   */
  @Column({ type: "boolean", name: "can_manage_tasks", default: false })
  canManageTasks: boolean;

  @Column({ type: "uuid", name: "updated_by", nullable: true })
  updatedBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updated_by" })
  updatedByUser?: User | null;
}
