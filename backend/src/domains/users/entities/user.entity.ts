import { Role } from "src/domains/roles/entities/role.entity";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  DeleteDateColumn,
  ManyToMany,
  JoinTable,
} from "typeorm";
import { Exclude } from "class-transformer";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

/**
 * User Entity
 *
 * ⚠️ SECURITY: Các fields nhạy cảm được đánh dấu @Exclude()
 * → Tự động loại bỏ khỏi API responses (qua TransformResponseInterceptor)
 */
@Entity("user")
export class User extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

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
}
