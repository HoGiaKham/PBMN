import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { UserGroupEntity } from "./user-group.entity";
import { User } from "src/domains/users/entities/user.entity";

/**
 * Entity cho User Group Permission
 * Phân quyền của user trong group
 */
@Entity("user_group_permission")
@Index("idx_user_group_permission_group_id", ["groupId"]) // Index cho query theo group
@Index("idx_user_group_permission_user_id", ["userId"]) // Index cho query theo user
@Index(["groupId", "userId"], { unique: true }) // Unique constraint: mỗi user chỉ có 1 permission trong 1 group
export class UserGroupPermissionEntity extends BaseSnowflakeEntity {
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

  /**
   * Permissions lưu dưới dạng JSON
   * VD: { canManageMembers: true, canEditConfig: false, canViewReports: true }
   */
  @Column({ type: "jsonb", name: "permissions" })
  permissions: Record<string, boolean>; // Object chứa các quyền

  @Column({ type: "uuid", nullable: true, name: "granted_by" })
  grantedBy?: string | null; // User nào đã cấp quyền

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "granted_by" })
  grantedByUser?: User | null;
}

