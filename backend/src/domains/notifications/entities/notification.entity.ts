import { User } from "src/domains/users/entities/user.entity";
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { NotificationStatus } from "../enums/notification-status.enum";
import { NotificationType } from "../enums/notification-type.enum";

@Entity("notification")
@Index("idx_notification_user_read_created", ["userId", "isRead", "createdAt"])
export class Notification {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int", nullable: true })
  @Index("idx_notification_user") // lọc theo user nhanh hơn
  userId: number | null;

  @ManyToOne(() => User, { onDelete: "CASCADE", nullable: true })
  @JoinColumn({ name: "userId" })
  user?: User | null;

  // Loại thông báo (enum để tránh sai chính tả)
  @Column({
    type: "enum",
    enum: NotificationType,
    default: NotificationType.INFO,
  })
  type: NotificationType;

  // Trạng thái xử lý (tuỳ use-case)
  @Column({
    type: "enum",
    enum: NotificationStatus,
    default: NotificationStatus.DEFAULT,
  })
  status: NotificationStatus;

  // Tiêu đề: nên để varchar có giới hạn độ dài (vd 255)
  @Column({ type: "varchar", length: 255 })
  title: string;

  // Nội dung có thể dài → text
  @Column({ type: "text" })
  content: string;

  // Đánh dấu đã đọc
  @Column({ type: "boolean", default: false })
  isRead: boolean;

  // Thời điểm đọc (hữu ích hơn chỉ boolean isRead)
  @Column({ type: "timestamptz", nullable: true })
  readAt: Date | null;

  @Column({ type: "json", nullable: true })
  meta?: Record<string, any> | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
