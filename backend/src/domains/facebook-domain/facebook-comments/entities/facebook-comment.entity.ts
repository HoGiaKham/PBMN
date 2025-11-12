import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";

/**
 * Entity cho Facebook Comment từ webhook feed
 * Lưu thông tin comment trên post Facebook
 */
@Entity("facebook_comment")
@Index(["commentId"], { unique: true })
@Index(["postId"])
@Index(["channelId", "createdTime"])
export class FacebookCommentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  commentId: string; // Facebook comment ID (từ value.comment_id)

  @Column()
  postId: string; // Facebook post ID (từ value.post_id)

  @Column({ nullable: true })
  parentId?: string; // Parent ID (có thể là post hoặc comment khác)

  @Column()
  channelId: number; // Channel ID (từ page ID)

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column()
  fromId: string; // Facebook user ID (từ value.from.id)

  @Column({ nullable: true })
  fromName?: string; // User name (từ value.from.name)

  @Column({ type: "text", nullable: true })
  message?: string; // Nội dung comment

  @Column({ type: "timestamptz" })
  createdTime: Date; // Facebook created_time (Unix timestamp)

  @Column({ type: "json", nullable: true })
  postData?: any; // Dữ liệu post (value.post) để lưu trữ

  @Column({ type: "json", nullable: true })
  rawPayload?: any; // Raw payload từ webhook để debug

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
