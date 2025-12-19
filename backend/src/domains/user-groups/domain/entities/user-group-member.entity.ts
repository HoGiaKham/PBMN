import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { UserGroupEntity } from "./user-group.entity";
import { UserGroupRole } from "src/shared/enums/user-group.enums";

/**
 * Entity cho User Group Member (Pivot Table)
 * Liên kết User với UserGroup và lưu vai trò trong nhóm
 */
@Entity("user_group_member")
@Index("idx_user_group_member_group_id", ["groupId"]) // Index cho query theo group
@Index("idx_user_group_member_user_id", ["userId"]) // Index cho query theo user
@Index(["groupId", "userId"], { unique: true }) // Unique constraint: mỗi user chỉ có 1 lần trong 1 group
export class UserGroupMemberEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "group_id" })
  groupId: string; // Group ID

  @ManyToOne(() => UserGroupEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "group_id" })
  group: UserGroupEntity;

  @Column({ type: "uuid", name: "user_id" })
  userId: string; // User ID

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({
    type: "enum",
    enum: UserGroupRole,
    default: UserGroupRole.MEMBER,
    name: "role",
  })
  role: UserGroupRole; // Vai trò trong nhóm (lead, member, manager)

  @Column({ type: "uuid", nullable: true, name: "added_by" })
  addedBy?: string | null; // User nào đã thêm thành viên này

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "added_by" })
  addedByUser?: User | null;

  @Column({ type: "boolean", default: true, name: "is_assignable" })
  isAssignable: boolean;

  @Column({ type: "timestamptz", nullable: true, name: "assignable_after" })
  assignableAfter?: Date | null;

  @Column({ type: "timestamptz", nullable: true, name: "assignable_until" })
  assignableUntil?: Date | null;

  @Column({ type: "text", nullable: true, name: "assignment_note" })
  assignmentNote?: string | null;
}
