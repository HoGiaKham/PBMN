import { User } from 'src/domains/users/entities/user.entity'
import {
	Entity,
	PrimaryGeneratedColumn,
	Column,
	CreateDateColumn,
	ManyToOne,
	JoinColumn,
} from 'typeorm'

@Entity('notification')
export class Notification {
	@PrimaryGeneratedColumn()
	id: number

	@Column()
	userId: number

	@ManyToOne(() => User, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'userId' })
	user: User

	@Column()
	type: string

	@Column({ type: 'text' })
	content: string

	@Column({ default: false })
	isRead: boolean

	@CreateDateColumn()
	createdAt: Date
}
