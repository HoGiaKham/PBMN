import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from "typeorm";
import { User } from "src/domains/users/entities/user.entity";
import { Account } from "./account.entity";

@Entity("account_user")
@Unique(["userId", "accountId"])
export class AccountUser {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User;

  @Column()
  accountId: number;

  @ManyToOne(() => Account, (account) => account.accountUsers, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "accountId" })
  account: Account;

  @Column({ type: "varchar", length: 1000, nullable: true })
  accessToken: string;

  @Column({ type: "varchar", length: 1000, nullable: true })
  refreshToken?: string;

  @Column({ type: "timestamptz", nullable: true })
  expiresAt?: Date;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
