import { Permission } from 'src/modules/permissions/entities/permission.entity';
import { User } from 'src/modules/users/entities/user.entity';
import {
	Entity,
	PrimaryGeneratedColumn,
	Column,
	ManyToMany,
	JoinTable,
} from 'typeorm';

@Entity('role')
export class Role {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ unique: true })
	name: string;

	@Column({ type: 'varchar', length: 1000, nullable: true })
	description: string;

	@ManyToMany(() => User, (user) => user.roles)
	users: User[];

	@ManyToMany(() => Permission, (permission) => permission.roles, { eager: true })
	@JoinTable({
		name: 'role_permissions',
		joinColumn: { name: 'role_id' },
		inverseJoinColumn: { name: 'permission_id' },
	})
	permissions: Permission[];
}
