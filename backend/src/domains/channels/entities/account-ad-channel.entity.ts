import { AdChannel } from 'src/domains/channels/entities/ad-channel.entity';
import { User } from 'src/domains/users/entities/user.entity';
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Account } from '../../accounts/entities/account.entity';

@Entity('account_ad_channel')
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

	@ManyToOne(() => User, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User;

	@ManyToOne(() => Account, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'accountId' })
	account: Account;

	@ManyToOne(() => AdChannel, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'adChannelId' })
	adChannel: AdChannel;

	@Column({ type: 'varchar', length: 1000, nullable: true })
	accessToken?: string;

	@CreateDateColumn()
	createdAt: Date;
}
