import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import {
  AdActionType,
  AdEntityType,
  AdActionStatus,
} from "../types/enums/ad-action-log.enum";

@Entity("ad_action_logs")
export class AdActionLog {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  @Index()
  adAccountId: string;

  @Column({ nullable: true })
  @Index()
  sourceAdId?: string;

  @Column({ type: "json", nullable: true })
  sourceAdIds?: string[];

  @Column({ type: "enum", enum: AdEntityType })
  @Index()
  entityType: AdEntityType;

  @Column({ type: "enum", enum: AdActionType })
  @Index()
  actionType: AdActionType;

  // 🟢 Đổi từ patternName -> description
  @Column({ type: "varchar", length: 255, nullable: true })
  @Index()
  description?: string;

  @Column({ type: "json" })
  payload: any;

  @Column({ type: "json", nullable: true })
  response?: any;

  @Column({ type: "json", nullable: true })
  error?: any;

  @Column({
    type: "enum",
    enum: AdActionStatus,
    default: AdActionStatus.PENDING,
  })
  @Index()
  status: AdActionStatus;

  @CreateDateColumn()
  @Index()
  createdAt: Date;

  @UpdateDateColumn()
  @Index()
  updatedAt: Date;
}
