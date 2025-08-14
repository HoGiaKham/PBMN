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
import { TableConfig } from './table-config.entity';
import { TableConfigContext } from '../enums/table-config-context.enum';

@Entity('table_config_active')
@Index(['userId', 'context'], { unique: true }) // mỗi user + context chỉ 1 bản ghi
export class TableConfigActive {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ type: 'bigint' })
	userId: number;

	@Column({ type: 'enum', enum: TableConfigContext })
	context: TableConfigContext;

	@Column({ type: 'int' })
	configId: number;

	@ManyToOne(() => TableConfig, { onDelete: 'CASCADE' })
	@JoinColumn({ name: 'configId' })
	config: TableConfig;

	@CreateDateColumn() createdAt: Date;
	@UpdateDateColumn() updatedAt: Date;
}
