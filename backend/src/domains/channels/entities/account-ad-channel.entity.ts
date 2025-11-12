import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { User } from "src/domains/users/entities/user.entity";
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Account } from "../../accounts/entities/account.entity";
import { AccountAdChannelRole } from "../types/enums/account-ad-channel-role.enum";

@Entity("account_ad_channel")
@Unique(["userId", "accountId", "adChannelId"])
export class AccountAdChannel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column()
  accountId: number;

  @Column()
  adChannelId: number;

  @Column({ default: false })
  isActive: boolean;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User;

  @ManyToOne(() => Account, { onDelete: "CASCADE" })
  @JoinColumn({ name: "accountId" })
  account: Account;

  @ManyToOne(() => AdChannel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "adChannelId" })
  adChannel: AdChannel;

  @Column({ type: "varchar", length: 1000, nullable: true })
  accessToken?: string;

  @Column({ nullable: true })
  ownerId?: string;

  @Column({ nullable: true })
  businessId?: string;

  @Column({ nullable: true })
  businessName?: string;

  @Column({ type: "json", nullable: true })
  userTasks?: string[];

  @Column({ type: "simple-array", nullable: true })
  roles?: AccountAdChannelRole[] | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
