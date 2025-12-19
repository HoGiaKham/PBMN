import { Role } from "src/domains/roles/domain/entities/role.entity";
import {
  Entity,
  Column,
  DeleteDateColumn,
  ManyToMany,
  JoinTable,
} from "typeorm";
import { Exclude } from "class-transformer";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * User Entity
 *
 * ⚠️ SECURITY: Các fields nhạy cảm được đánh dấu @Exclude()
 * → Tự động loại bỏ khỏi API responses (qua TransformResponseInterceptor)
 */
@Entity("user")
export class User extends BaseSnowflakeEntity {
  @Column({ unique: true, name: "username" })
  username: string;

  @Exclude() // ⚠️ KHÔNG BAO GIỜ trả về password trong response
  @Column({ name: "password" })
  password: string;

  @Column({ nullable: true, name: "full_name" })
  fullName: string;

  @Column({ default: true, name: "is_active" })
  isActive: boolean;

  @Exclude() // Không cần thiết cho client
  @DeleteDateColumn({ type: "timestamptz", nullable: true, name: "deleted_at" })
  deletedAt?: Date;

  @ManyToMany(() => Role, (role) => role.users)
  @JoinTable({
    name: "user_roles",
    joinColumn: { name: "user_id" },
    inverseJoinColumn: { name: "role_id" },
  })
  roles: Role[];

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;
}
