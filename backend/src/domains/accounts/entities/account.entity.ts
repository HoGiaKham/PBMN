import { User } from 'src/domains/users/entities/user.entity';
import {
	Column,
	CreateDateColumn,
	DeleteDateColumn,
	Entity,
	JoinColumn,
	ManyToOne,
	OneToMany,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from 'typeorm';
import { AccountProvider, AccountProviderEnum } from './../types/account-provider.type';
import { AccountChannel } from './account-channel.entity';


@Entity('account')
export class Account {
	@PrimaryGeneratedColumn()
	id: number;

	@Column()
	userId: number;

	@ManyToOne(() => User, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User;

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

	@Column({ type: 'varchar', length: 1000, nullable: true })
	accessToken: string;

	@Column({ type: 'varchar', length: 1000, nullable: true })
	refreshToken?: string;

	@Column({ nullable: true })
	expiresAt?: Date;

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;

	@DeleteDateColumn()
	deletedAt: Date;

	@OneToMany(() => AccountChannel, (ac) => ac.account)
	accountChannels: AccountChannel[];
}
