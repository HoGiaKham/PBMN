import { Column, DeleteDateColumn, Entity, OneToMany, Unique } from "typeorm";
import {
  AccountProvider,
  AccountProviderEnum,
} from "../types/account-provider.type";
import { AccountUser } from "./account-user.entity";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("account")
@Unique("UQ_account_provider_account", ["providerAccountId", "provider"])
export class Account extends BaseSnowflakeEntity {
  @Column({ type: "enum", enum: AccountProviderEnum, name: "provider" })
  provider: AccountProvider;

  @Column({ name: "provider_account_id" })
  providerAccountId: string;

  @Column({ name: "provider_account_name" })
  providerAccountName: string;

  @Column({ nullable: true, name: "provider_account_email" })
  providerAccountEmail?: string;

  @Column({
    type: "varchar",
    length: 1000,
    nullable: true,
    name: "provider_account_avatar_url",
  })
  providerAccountAvatarUrl?: string;
  @DeleteDateColumn({ type: "timestamptz", name: "deleted_at" })
  deletedAt: Date;

  @OneToMany(() => AccountUser, (au) => au.account)
  accountUsers: AccountUser[];

  @OneToMany(() => AccountAdChannel, (aac) => aac.account)
  accountAdChannels: AccountAdChannel[];
}
