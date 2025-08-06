import { AccountChannel } from 'src/domains/accounts/entities/account-channel.entity';
import { User } from 'src/domains/users/entities/user.entity';
import {
	Column,
	CreateDateColumn,
	Entity,
	JoinColumn,
	ManyToOne,
	OneToMany,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from 'typeorm';
import { ChannelProvider, ChannelProviderEnum } from '../types/channel-provider.type';

@Entity('channel')
export class Channel {
	@PrimaryGeneratedColumn()
	id: number;

	@Column()
	accountId: number;

	@Column()
	userId: number;

	@ManyToOne(() => User, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User;

	@Column()
	providerId: string;

	@Column()
	providerName: string;

	@Column({ nullable: true })
	providerCategory?: string;

	@Column({ type: 'varchar', length: 1000, nullable: true })
	providerPicture?: string;

	@Column({ type: 'enum', enum: ChannelProviderEnum })
	provider: ChannelProvider;

	@OneToMany(() => AccountChannel, (ac) => ac.channel)
	accountChannels: AccountChannel[];

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;
}
