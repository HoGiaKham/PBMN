import {
  Entity,
  Column,
  ManyToOne,
  PrimaryGeneratedColumn,
  JoinColumn,
  Unique,
} from "typeorm";
import { Account } from "../../accounts/entities/account.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { User } from "src/domains/users/entities/user.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("account_channel")
@Unique(["userId", "accountId", "channelId"])
export class AccountChannel extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id" })
  userId: number;

  @Column({ name: "account_id" })
  accountId: number;

  @Column({ name: "channel_id" })
  channelId: number;

  @Column({ default: false, name: "is_active" })
  isActive: boolean;

  @Column({ type: "json", nullable: true, name: "tasks" })
  tasks?: string[];

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @ManyToOne(() => Account, { onDelete: "CASCADE" })
  @JoinColumn({ name: "account_id" })
  account: Account;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ nullable: true, name: "business_id" })
  businessId?: string;

  @Column({ nullable: true, name: "business_name" })
  businessName?: string;

  @Column({
    type: "varchar",
    length: 1000,
    nullable: true,
    name: "access_token",
  })
  accessToken?: string;

  @Column({ type: "timestamptz", nullable: true, name: "expires_at" })
  expiresAt?: Date;
}
