import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/domain/entities/user.entity";

/**
 * Entity cho Employee
 * Quản lý thông tin nhân viên
 */
@Entity("employees")
@Index("idx_employee_code", ["code"]) // Index cho search theo mã nhân viên
@Index("idx_employee_email", ["email"]) // Index cho search theo email
@Index("idx_employee_phone", ["phone"]) // Index cho search theo số điện thoại
export class EmployeeEntity extends BaseSnowflakeEntity {
  @Column({ name: "code", length: 50, unique: true })
  code: string; // Mã nhân viên

  @Column({ name: "full_name", length: 255 })
  fullName: string; // Họ và tên

  @Column({ name: "email", length: 255, nullable: true })
  email?: string; // Email

  @Column({ name: "phone", length: 20, nullable: true })
  phone?: string; // Số điện thoại

  @Column({ type: "text", nullable: true, name: "address" })
  address?: string; // Địa chỉ

  @Column({ type: "uuid", name: "created_by" })
  createdBy: string; // User tạo

  @ManyToOne(() => User, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "created_by" })
  creator: User;

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean; // Trạng thái active

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;
}
