import { Entity, Column, ManyToOne, JoinColumn, Unique } from "typeorm";
import { User } from "src/domains/users/domain/entities/user.entity";
import { Account } from "./account.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("account_user")
@Unique("UQ_account_user_user_account", ["userId", "accountId"])
export class AccountUser extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "user_id" })
  userId: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "uuid", name: "account_id" })
  accountId: string;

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
