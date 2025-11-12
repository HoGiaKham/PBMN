import { User } from "src/domains/users/entities/user.entity";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from "typeorm";
import { NotificationStatus } from "../enums/notification-status.enum";
import { NotificationType } from "../enums/notification-type.enum";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("notification")
@Index("idx_notification_user_read_created", ["userId", "isRead", "createdAt"])
export class Notification extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int", nullable: true, name: "user_id" })
  @Index("idx_notification_user") // lọc theo user nhanh hơn
  userId: number | null;

  @ManyToOne(() => User, { onDelete: "CASCADE", nullable: true })
  @JoinColumn({ name: "user_id" })
  user?: User | null;

  // Loại thông báo (enum để tránh sai chính tả)
  @Column({
    type: "enum",
    enum: NotificationType,
    default: NotificationType.INFO,
    name: "type",
  })
  type: NotificationType;

  // Trạng thái xử lý (tuỳ use-case)
  @Column({
    type: "enum",
    enum: NotificationStatus,
    default: NotificationStatus.DEFAULT,
    name: "status",
  })
  status: NotificationStatus;

  // Tiêu đề: nên để varchar có giới hạn độ dài (vd 255)
  @Column({ type: "varchar", length: 255, name: "title" })
  title: string;

  // Nội dung có thể dài → text
  @Column({ type: "text", name: "content" })
  content: string;

  // Đánh dấu đã đọc
  @Column({ type: "boolean", default: false, name: "is_read" })
  isRead: boolean;

  // Thời điểm đọc (hữu ích hơn chỉ boolean isRead)
  @Column({ type: "timestamptz", nullable: true, name: "read_at" })
  readAt: Date | null;

  @Column({ type: "json", nullable: true, name: "meta" })
  meta?: Record<string, any> | null;
}
