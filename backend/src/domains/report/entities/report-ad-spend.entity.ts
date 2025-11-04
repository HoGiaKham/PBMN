import {
  Column,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("report_ad_spend")
@Index(["adChannelId", "dateStart", "dateStop"], { unique: true })
export class ReportAdSpend {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  @Index()
  adChannelId: number;

  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  spend: number;

  @Column({ type: "date" })
  dateStart: Date;

  @Column({ type: "date" })
  dateStop: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
