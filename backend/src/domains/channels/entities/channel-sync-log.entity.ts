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
import { Channel } from "./channel.entity";

export enum SyncLogStatus {
  QUEUED = "QUEUED",
  PROCESSING = "PROCESSING",
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
  PARTIAL = "PARTIAL",
}

/**
 * Entity lưu log chi tiết về quá trình đồng bộ channel
 * Mỗi lần sync sẽ tạo một record mới
 */
@Entity("channel_sync_logs")
@Index("IDX_channel_sync_log_channel", ["channelId"])
@Index("IDX_channel_sync_log_account", ["accountId"])
@Index("IDX_channel_sync_log_status", ["status"])
@Index("IDX_channel_sync_log_created", ["createdAt"])
export class ChannelSyncLogEntity {
  @PrimaryGeneratedColumn()
  id: number;


  @Column()
  channelId: number;

  @Column()
  accountId: number;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column({ type: "varchar", length: 50 })
  status: SyncLogStatus;

  @Column({ type: "text", nullable: true })
  message?: string;

  @Column({ type: "json", nullable: true })
  messages?: string[];

  @Column({ type: "text", nullable: true })
  errorMessage?: string;

  @Column({ type: "text", nullable: true })
  errorStack?: string;

  @Column({ type: "int", nullable: true })
  httpStatusCode?: number;

  /**
   * URL của request bị lỗi (để có thể retry)
   */
  @Column({ type: "text", nullable: true })
  failedUrl?: string;

  /**
   * Checkpoint: Last successfully processed pagination URL (để resume khi server restart)
   */
  @Column({ type: "text", nullable: true })
  lastProcessedUrl?: string;

  /**
   * Request payload (nếu cần retry)
   */
  @Column({ type: "json", nullable: true })
  requestPayload?: Record<string, any>;

  /**
   * Response từ API (nếu có)
   */
  @Column({ type: "json", nullable: true })
  responseData?: Record<string, any>;

  /**
   * Số lượng conversations đã sync thành công
   */
  @Column({ type: "int", default: 0 })
  successCount: number;

  /**
   * Số lượng conversations bị lỗi
   */
  @Column({ type: "int", default: 0 })
  failedCount: number;

  /**
   * Thời gian bắt đầu sync
   */
  @Column({ type: "timestamptz", nullable: true })
  startedAt?: Date;

  /**
   * Thời gian kết thúc sync
   */
  @Column({ type: "timestamptz", nullable: true })
  completedAt?: Date;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
