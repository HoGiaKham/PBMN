import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import {
  AccountProvider,
  AccountProviderEnum,
} from "../types/account-provider.type";
import { AccountUser } from "./account-user.entity";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";

@Entity("account")
@Unique(["providerAccountId", "provider"])
export class Account {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "enum", enum: AccountProviderEnum })
  provider: AccountProvider;

  @Column()
  providerAccountId: string;

  @Column()
  providerAccountName: string;

  @Column({ nullable: true })
  providerAccountEmail?: string;

  @Column({ type: "varchar", length: 1000, nullable: true })
  providerAccountAvatarUrl?: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;

  @DeleteDateColumn({ type: "timestamptz" })
  deletedAt: Date;

  @OneToMany(() => AccountUser, (au) => au.account)
  accountUsers: AccountUser[];

  @OneToMany(() => AccountAdChannel, (aac) => aac.account)
  accountAdChannels: AccountAdChannel[];
}
