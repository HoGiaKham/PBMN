import { Column, Entity, Index } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Index("idx_page_welcome_message_user_id", ["userId"])
@Entity("page_welcome_message")
export class PageWelcomeMessage extends BaseSnowflakeEntity {
  @Column({ name: "name" })
  name: string;

  @Column({ type: "bigint", name: "user_id" })
  userId: string;

  @Column({ type: "json", name: "config" })
  config: Record<string, any>;
}
