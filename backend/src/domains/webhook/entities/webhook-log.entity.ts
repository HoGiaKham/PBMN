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

  @Column({ type: "varchar", length: 100 })
  source: string; // Ví dụ: 'facebook', 'tiktok', 'google'

  @Column({ type: "varchar", length: 100, nullable: true })
  event: string; // Loại event nếu có, vd: 'adaccount_update'

  @Column({ type: "json" })
  payload: Record<string, any>;

  @Column({ type: "json", nullable: true })
  metadata?: Record<string, any>;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
