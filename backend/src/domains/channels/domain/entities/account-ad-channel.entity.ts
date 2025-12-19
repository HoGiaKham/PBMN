import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from "typeorm";
import { Account } from "../../../accounts/domain/entities/account.entity";
import { AccountAdChannelRole } from "../../types/enums/account-ad-channel-role.enum";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("account_ad_channel")
@Unique("UQ_account_ad_channel_user_account_channel", [
  "userId",
  "accountId",
  "adChannelId",
])
@Index("idx_account_ad_channel_roles", ["roles"])
export class AccountAdChannel extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "user_id" })
  userId: string;

  @Column({ type: "uuid", name: "account_id" })
  accountId: string;

  @Column({ type: "uuid", name: "ad_channel_id" })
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

  @Column({ type: "jsonb", default: "[]", name: "roles" })
  roles: AccountAdChannelRole[] = [];
}
