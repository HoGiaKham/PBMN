import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { ColumnFormat, DataSource } from '../enums';
import { ColumnGroup } from './column-group.entity';

@Entity('column_def')
export class ColumnDef {
	@PrimaryGeneratedColumn()
	id: number;

	@Index({ unique: true })
	@Column({ type: 'varchar', length: 128 })
	key: string;

	@Column({ type: 'varchar', length: 160 })
	label: string;

	@Column({ type: 'varchar', length: 300, nullable: true })
	description?: string;

	@Column({ type: 'enum', enum: ColumnFormat })
	format: ColumnFormat;

	@Column({ type: 'enum', enum: DataSource })
	source: DataSource;

	@Column({ type: 'int', default: 120 })
	defaultWidth: number;

	@Column({ type: 'boolean', default: false })
	defaultVisible: boolean;

	@Column({ type: 'boolean', default: false })
	defaultFetch: boolean;

	@Column({ type: 'int', default: 0 })
	defaultOrder: number;

	@ManyToOne(() => ColumnGroup, (g) => g.columns, { nullable: false, onDelete: 'RESTRICT' })
	group: ColumnGroup;

	@CreateDateColumn()
	createdAt: Date;

	@UpdateDateColumn()
	updatedAt: Date;
}
