import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("template_campaign")
export class TemplateCampaign extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id" })
  userId: number;

  @Column({ name: "name" })
  name: string;

  // JSON tổng hợp cả campaign, adset, ad
  @Column({ type: "json", name: "config" })
  config: {
    campaign: Record<string, any>;
    adset: Record<string, any>;
    ad: Record<string, any>;
  };
}
