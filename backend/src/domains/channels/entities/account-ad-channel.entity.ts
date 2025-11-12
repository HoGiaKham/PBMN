import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { User } from "src/domains/users/entities/user.entity";
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import { Account } from "../../accounts/entities/account.entity";
import { AccountAdChannelRole } from "../types/enums/account-ad-channel-role.enum";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("account_ad_channel")
@Unique(["userId", "accountId", "adChannelId"])
export class AccountAdChannel extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id" })
  userId: number;

  @Column({ name: "account_id" })
  accountId: number;

  @Column({ name: "ad_channel_id" })
  adChannelId: number;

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
