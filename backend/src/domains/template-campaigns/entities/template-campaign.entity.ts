import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("template_campaign")
export class TemplateCampaign {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column()
  name: string;

  // JSON tổng hợp cả campaign, adset, ad
  @Column({ type: "json" })
  config: {
    campaign: Record<string, any>;
    adset: Record<string, any>;
    ad: Record<string, any>;
  };

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
