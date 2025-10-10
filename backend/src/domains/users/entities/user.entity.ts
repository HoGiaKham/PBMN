import { Role } from "src/domains/roles/entities/role.entity";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToMany,
  JoinTable,
} from "typeorm";
import { Exclude } from "class-transformer";

/**
 * User Entity
 * 
 * ⚠️ SECURITY: Các fields nhạy cảm được đánh dấu @Exclude()
 * → Tự động loại bỏ khỏi API responses (qua TransformResponseInterceptor)
 */
@Entity("user")
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  @Exclude() // ⚠️ KHÔNG BAO GIỜ trả về password trong response
  @Column()
  password: string;

  @Column({ nullable: true })
  fullName: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Exclude() // Không cần thiết cho client
  @DeleteDateColumn({ nullable: true })
  deletedAt?: Date;

  @ManyToMany(() => Role, (role) => role.users, { eager: true })
  @JoinTable({
    name: "user_roles",
    joinColumn: { name: "user_id" },
    inverseJoinColumn: { name: "role_id" },
  })
  roles: Role[];
}
