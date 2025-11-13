import { Column, Entity } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("template_campaign")
export class TemplateCampaign extends BaseSnowflakeEntity {
  @Column({ type: "bigint", name: "user_id" })
  userId: string;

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
