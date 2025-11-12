import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Index("idx_page_welcome_message_user_id", ["userId"])
@Entity("page_welcome_message")
export class PageWelcomeMessage extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "name" })
  name: string;

  @Column({ name: "user_id" })
  userId: number;

  @Column({ type: "json", name: "config" })
  config: Record<string, any>;
}
