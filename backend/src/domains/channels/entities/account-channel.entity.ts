import {
  Entity,
  Column,
  ManyToOne,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  JoinColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Account } from "../../accounts/entities/account.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { User } from "src/domains/users/entities/user.entity";

@Entity("account_channel")
@Unique(["userId", "accountId", "channelId"])
export class AccountChannel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column()
  accountId: number;

  @Column()
  channelId: number;

  @Column({ default: false })
  isActive: boolean;

  @Column({ type: "json", nullable: true })
  tasks?: string[];

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User;

  @ManyToOne(() => Account, { onDelete: "CASCADE" })
  @JoinColumn({ name: "accountId" })
  account: Account;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column({ nullable: true })
  businessId?: string;

  @Column({ nullable: true })
  businessName?: string;

  @Column({ type: "varchar", length: 1000, nullable: true })
  accessToken?: string;

  @Column({ type: "timestamptz", nullable: true })
  expiresAt?: Date;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
