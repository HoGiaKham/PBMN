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
  @PrimaryColumn({ type: "bigint", name: "ad_channel_id" })
  adChannelId: string;

  @PrimaryColumn({ type: "date", name: "date_start" })
  dateStart: Date;

  @PrimaryColumn({ type: "date", name: "date_stop" })
  dateStop: Date;

  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "spend",
  })
  spend: number;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updatedAt: Date;
}
