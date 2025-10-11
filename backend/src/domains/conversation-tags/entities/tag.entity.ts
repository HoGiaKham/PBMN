import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "src/domains/users/entities/user.entity";

/**
 * Entity cho Tag chung (shared tags)
 * Tất cả user có thể tạo và sử dụng các tag này
 */
@Entity("tags")
@Index(["name"], { unique: true }) // Tag name phải unique toàn hệ thống
export class TagEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50 })
  name: string; // Tên tag (VD: "VIP", "Quan trọng", "Cần xử lý")

  @Column({ length: 7, default: "#3B82F6" })
  color: string; // Màu tag (hex color, VD: "#3B82F6")

  @Column({ nullable: true })
  createdBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "createdBy" })
  creator?: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

