import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { User } from "src/domains/users/entities/user.entity";
import { Column, Entity, JoinColumn, ManyToOne, Unique } from "typeorm";
import { Account } from "../../accounts/entities/account.entity";
import { AccountAdChannelRole } from "../types/enums/account-ad-channel-role.enum";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("account_ad_channel")
@Unique("UQ_account_ad_channel_user_account_channel", [
  "userId",
  "accountId",
  "adChannelId",
])
export class AccountAdChannel extends BaseSnowflakeEntity {
  @Column({ type: "bigint", name: "user_id" })
  userId: string;

  @Column({ type: "bigint", name: "account_id" })
  accountId: string;

  @Column({ type: "bigint", name: "ad_channel_id" })
  adChannelId: string;

  @Column({ default: false, name: "is_active" })
  isActive: boolean;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @ManyToOne(() => Account, { onDelete: "CASCADE" })
  @JoinColumn({ name: "account_id" })
  account: Account;

  @ManyToOne(() => AdChannel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ad_channel_id" })
  adChannel: AdChannel;

  @Column({
    type: "varchar",
    length: 1000,
    nullable: true,
    name: "access_token",
  })
  accessToken?: string;

  @Column({ nullable: true, name: "owner_id" })
  ownerId?: string;

  @Column({ nullable: true, name: "business_id" })
  businessId?: string;

  @Column({ nullable: true, name: "business_name" })
  businessName?: string;

  @Column({ type: "json", nullable: true, name: "user_tasks" })
  userTasks?: string[];

  @Column({ type: "simple-array", nullable: true, name: "roles" })
  roles?: AccountAdChannelRole[] | null;
}
