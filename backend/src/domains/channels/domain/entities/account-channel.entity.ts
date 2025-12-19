import { Entity, Column, ManyToOne, JoinColumn, Unique, Index } from "typeorm";
import { Account } from "../../../accounts/domain/entities/account.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { AccountChannelRole } from "../../types/enums/account-channel-role.enum";

@Entity("account_channel")
@Unique("UQ_account_channel_user_account_channel", [
  "userId",
  "accountId",
  "channelId",
])
@Index("idx_account_channel_roles", ["roles"])
export class AccountChannel extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "user_id" })
  userId: string;

  @Column({ type: "uuid", name: "account_id" })
  accountId: string;

  @Column({ type: "uuid", name: "channel_id" })
  channelId: string;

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

  @Column({ type: "jsonb", default: "[]", name: "roles" })
  roles: AccountChannelRole[] = [];
}
