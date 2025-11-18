import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesaleFlowAssignmentEntity } from "./telesale-flow-assignment.entity";
import { UserGroupEntity } from "src/domains/user-groups/entities/user-group.entity";

@Entity("telesale_flow_assignment_group")
@Index("IDX_telesale_flow_assignment_group_unique", ["flowId", "groupId"], {
  unique: true,
})
export class TelesaleFlowAssignmentGroupEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "flow_id" })
  flowId: string;

  @Column({ type: "uuid", name: "group_id" })
  groupId: string;

  @ManyToOne(
    () => TelesaleFlowAssignmentEntity,
    (flow) => flow.groups,
    { onDelete: "CASCADE" },
  )
  @JoinColumn({ name: "flow_id" })
  flow: TelesaleFlowAssignmentEntity;

  @ManyToOne(() => UserGroupEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "group_id" })
  group: UserGroupEntity;
}

