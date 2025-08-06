import { Column, CreateDateColumn, DeleteDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { AccountProvider, AccountProviderEnum } from "../types/account-provider.type";
import { AccountUser } from "./account-user.entity";

@Entity('account')
export class Account {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ type: 'enum', enum: AccountProviderEnum })
	provider: AccountProvider;

	@Column()
	providerAccountId: string;

	@Column()
	providerAccountName: string;

	@Column({ nullable: true })
	providerAccountEmail?: string;

	@Column({ type: 'varchar', length: 1000, nullable: true })
	providerAccountAvatarUrl?: string;

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;

	@DeleteDateColumn()
	deletedAt: Date;

	@OneToMany(() => AccountUser, (au) => au.account)
	accountUsers: AccountUser[];
}
