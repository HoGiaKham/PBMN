import {
  Column,
  Entity,
  Index,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("report_ad_spend")
@Index(["adChannelId", "dateStart", "dateStop"], { unique: true })
export class ReportAdSpend {
  @PrimaryColumn()
  adChannelId: number;

  @PrimaryColumn({ type: "date" })
  dateStart: Date;

  @PrimaryColumn({ type: "date" })
  dateStop: Date;

  @Column({ type: "decimal", precision: 15, scale: 2, default: 0 })
  spend: number;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
