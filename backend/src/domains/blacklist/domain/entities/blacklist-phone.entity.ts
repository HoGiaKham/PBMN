import { Column, Entity, Index, ManyToOne, JoinColumn } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/domain/entities/user.entity";

/**
 * Entity cho BlacklistPhone
 * Quản lý danh sách số điện thoại bị đưa vào blacklist
 */
@Entity("blacklist_phone")
@Index("idx_blacklist_phone_phone", ["phone"], { unique: true }) // Unique constraint: mỗi số điện thoại chỉ có 1 record
@Index("idx_blacklist_phone_created_by", ["createdBy"]) // Index cho query theo người tạo
@Index("idx_blacklist_phone_updated_by", ["updatedBy"]) // Index cho query theo người cập nhật
@Index("idx_blacklist_phone_created_at", ["createdAt"]) // Index cho order/filter theo ngày tạo
export class BlacklistPhoneEntity extends BaseSnowflakeEntity {
  @Column({ name: "phone", type: "varchar", length: 20 })
  phone: string; // Số điện thoại bị blacklist

  @Column({ type: "uuid", nullable: true, name: "created_by" })
  createdBy?: string | null; // ID người tạo

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  creator?: User; // Quan hệ với User tạo

  @Column({ type: "uuid", nullable: true, name: "updated_by" })
  updatedBy?: string | null; // ID người cập nhật

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updated_by" })
  updater?: User; // Quan hệ với User cập nhật
}

