import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
} from "typeorm";
import { User } from "src/domains/users/entities/user.entity";
import { Account } from "./account.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("account_user")
@Unique(["userId", "accountId"])
export class AccountUser extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id" })
  userId: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "account_id" })
  accountId: number;

  @ManyToOne(() => Account, (account) => account.accountUsers, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "account_id" })
  account: Account;

  @Column({
    type: "varchar",
    length: 1000,
    nullable: true,
    name: "access_token",
  })
  accessToken: string;

  @Column({
    type: "varchar",
    length: 1000,
    nullable: true,
    name: "refresh_token",
  })
  refreshToken?: string;

  @Column({ type: "timestamptz", nullable: true, name: "expires_at" })
  expiresAt?: Date;
}
