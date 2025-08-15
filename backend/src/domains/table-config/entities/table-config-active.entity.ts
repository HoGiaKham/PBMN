import {
	Column,
	CreateDateColumn,
	Entity,
	Index,
	JoinColumn,
	ManyToOne,
	PrimaryGeneratedColumn,
	UpdateDateColumn,
} from 'typeorm';
import { TableConfigSource } from '../enums/table-config-context.enum';
import { TableConfig } from './table-config.entity';

@Entity('table_config_active')
@Index(['userId', 'source'], { unique: true }) // mỗi user + source chỉ 1 bản ghi
export class TableConfigActive {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ type: 'bigint' })
	userId: number;

	@Column({ type: 'enum', enum: TableConfigSource })
	source: TableConfigSource;

	@Column({ type: 'int' })
	configId: number;

	@ManyToOne(() => TableConfig, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'configId' })
	config: TableConfig;

	@CreateDateColumn() createdAt: Date;
	@UpdateDateColumn() updatedAt: Date;
}
