import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { UserGroupType } from "src/shared/enums/user-group.enums";
import { UserGroupMemberEntity } from "./user-group-member.entity";

/**
 * Entity cho User Group
 * Quản lý nhóm các user với cấu hình và phân quyền chung
 */
@Entity("user_group")
@Index("idx_user_group_name", ["name"]) // Index cho search theo tên
@Index("idx_user_group_type", ["type"]) // Index cho filter theo loại
@Index("idx_user_group_created_by", ["createdBy"]) // Index cho query theo người tạo
@Index(["type", "isActive"]) // Composite index cho query theo type và active
export class UserGroupEntity extends BaseSnowflakeEntity {
  @Column({ name: "name", length: 255 })
  name: string; // Tên nhóm

  @Column({ type: "text", nullable: true, name: "description" })
  description?: string; // Mô tả nhóm

  @Column({
    type: "enum",
    enum: UserGroupType,
    name: "type",
  })
  type: UserGroupType; // Loại nhóm (digital_marketing, sale, HR, ...)

  @Column({ type: "uuid", name: "created_by" })
  createdBy: string; // User tạo nhóm

  @ManyToOne(() => User, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "created_by" })
  creator: User;

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean; // Trạng thái active

  /**
   * Cấu hình nhóm (JSON) - lưu các setting chung
   */
  @Column({ type: "jsonb", nullable: true, name: "config" })
  config?: Record<string, any> | null;

  /**
   * Quan hệ với members
   */
  @OneToMany(() => UserGroupMemberEntity, (member) => member.group)
  members: UserGroupMemberEntity[];

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;
}
