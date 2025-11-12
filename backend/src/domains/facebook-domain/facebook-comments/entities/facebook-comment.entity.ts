import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

/**
 * Entity cho Facebook Comment từ webhook feed
 * Lưu thông tin comment trên post Facebook
 */
@Entity("facebook_comment")
@Index(["commentId"], { unique: true })
@Index(["postId"])
@Index(["channelId", "createdTime"])
export class FacebookCommentEntity extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "comment_id" })
  commentId: string; // Facebook comment ID (từ value.comment_id)

  @Column({ name: "post_id" })
  postId: string; // Facebook post ID (từ value.post_id)

  @Column({ nullable: true, name: "parent_id" })
  parentId?: string; // Parent ID (có thể là post hoặc comment khác)

  @Column({ name: "channel_id" })
  channelId: number; // Channel ID (từ page ID)

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ name: "from_id" })
  fromId: string; // Facebook user ID (từ value.from.id)

  @Column({ nullable: true, name: "from_name" })
  fromName?: string; // User name (từ value.from.name)

  @Column({ type: "text", nullable: true, name: "message" })
  message?: string; // Nội dung comment

  @Column({ type: "timestamptz", name: "created_time" })
  createdTime: Date; // Facebook created_time (Unix timestamp)

  @Column({ type: "json", nullable: true, name: "post_data" })
  postData?: any; // Dữ liệu post (value.post) để lưu trữ

  @Column({ type: "json", nullable: true, name: "raw_payload" })
  rawPayload?: any; // Raw payload từ webhook để debug
}
