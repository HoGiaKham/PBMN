import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { Channel } from "./channel.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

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
export class ChannelSyncLogEntity extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "channel_id" })
  channelId: number;

  @Column({ name: "account_id" })
  accountId: number;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ type: "varchar", length: 50, name: "status" })
  status: SyncLogStatus;

  @Column({ type: "text", nullable: true, name: "message" })
  message?: string;

  @Column({ type: "json", nullable: true, name: "messages" })
  messages?: string[];

  @Column({ type: "text", nullable: true, name: "error_message" })
  errorMessage?: string;

  @Column({ type: "text", nullable: true, name: "error_stack" })
  errorStack?: string;

  @Column({ type: "int", nullable: true, name: "http_status_code" })
  httpStatusCode?: number;

  /**
   * URL của request bị lỗi (để có thể retry)
   */
  @Column({ type: "text", nullable: true, name: "failed_url" })
  failedUrl?: string;

  /**
   * Checkpoint: Last successfully processed pagination URL (để resume khi server restart)
   */
  @Column({ type: "text", nullable: true, name: "last_processed_url" })
  lastProcessedUrl?: string;

  /**
   * Request payload (nếu cần retry)
   */
  @Column({ type: "json", nullable: true, name: "request_payload" })
  requestPayload?: Record<string, any>;

  /**
   * Response từ API (nếu có)
   */
  @Column({ type: "json", nullable: true, name: "response_data" })
  responseData?: Record<string, any>;

  /**
   * Số lượng conversations đã sync thành công
   */
  @Column({ type: "int", default: 0, name: "success_count" })
  successCount: number;

  /**
   * Số lượng conversations bị lỗi
   */
  @Column({ type: "int", default: 0, name: "failed_count" })
  failedCount: number;

  /**
   * Thời gian bắt đầu sync
   */
  @Column({ type: "timestamptz", nullable: true, name: "started_at" })
  startedAt?: Date;

  /**
   * Thời gian kết thúc sync
   */
  @Column({ type: "timestamptz", nullable: true, name: "completed_at" })
  completedAt?: Date;
}
