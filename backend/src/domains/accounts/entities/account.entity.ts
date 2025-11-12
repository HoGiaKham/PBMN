import {
  Column,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import {
  AccountProvider,
  AccountProviderEnum,
} from "../types/account-provider.type";
import { AccountUser } from "./account-user.entity";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("account")
@Unique(["providerAccountId", "provider"])
export class Account extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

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
