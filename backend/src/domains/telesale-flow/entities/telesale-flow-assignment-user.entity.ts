import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesaleFlowAssignmentEntity } from "./telesale-flow-assignment.entity";
import { User } from "src/domains/users/entities/user.entity";

@Entity("telesale_flow_assignment_user")
@Index("uq_telesale_flow_assignment_user", ["flowId", "userId"], {
  unique: true,
})
export class TelesaleFlowAssignmentUserEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "flow_id" })
  flowId: string;

  @ManyToOne(() => TelesaleFlowAssignmentEntity, (flow) => flow.userSettings, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "flow_id" })
  flow: TelesaleFlowAssignmentEntity;

  @Column({ type: "uuid", name: "user_id" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "boolean", name: "is_enabled", default: true })
  isEnabled: boolean;

  @Column({ type: "uuid", name: "updated_by", nullable: true })
  updatedBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updated_by" })
  updatedByUser?: User | null;
}


