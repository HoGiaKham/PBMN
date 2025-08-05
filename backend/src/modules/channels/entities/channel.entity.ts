import { Account } from 'src/modules/accounts/entities/account.entity';
import {
	Entity,
	PrimaryGeneratedColumn,
	Column,
	CreateDateColumn,
	UpdateDateColumn,
	ManyToOne,
	JoinColumn,
} from 'typeorm';
import { ChannelProvider, ChannelProviderEnum } from '../types/channel-provider.type';
import { User } from 'src/modules/users/entities/user.entity';

@Entity('channel')
export class Channel {
	@PrimaryGeneratedColumn()
	id: number;

	@Column()
	name: string;

	@Column()
	pageId: string;

	@Column({ nullable: true })
	category?: string;

	@Column({ type: 'varchar', length: 1000, nullable: true })
	pictureUrl?: string;

	@Column({ type: 'varchar', length: 1000, nullable: true })
	accessToken?: string;

	@Column({ type: 'enum', enum: ChannelProviderEnum })
	provider: ChannelProvider;

	@ManyToOne(() => Account, (account) => account.channels, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'accountId' })
	account: Account;

	@Column()
	accountId: number;

	@Column()
	userId: number;

	@ManyToOne(() => User, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User;

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;
}
