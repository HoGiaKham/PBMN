import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from "typeorm";

@Entity("webhook_log")
export class WebhookLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "varchar", length: 100, name: "source" })
  source: string; // Ví dụ: 'facebook', 'tiktok', 'google'

  @Column({ type: "varchar", length: 100, nullable: true, name: "event" })
  event: string; // Loại event nếu có, vd: 'adaccount_update'

  @Column({ type: "json", name: "payload" })
  payload: Record<string, any>;

  @Column({ type: "json", nullable: true, name: "metadata" })
  metadata?: Record<string, any>;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;
}
