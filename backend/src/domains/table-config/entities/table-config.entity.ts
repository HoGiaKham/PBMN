import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export enum TableConfigScope {
	USER = 'user',
	GLOBAL = 'global',
}

export interface SettingColumnConfig {
	columnId: number;
	selected: boolean;
	visible: boolean;
	orderIndex: number;
	width?: number;
	pinned?: boolean;
}

@Entity('table_config')
@Index(['ownerId', 'name', 'scope'], { unique: true })
export class TableConfig {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ type: 'varchar', length: 160 })
	name: string;

	@Column({ type: 'bigint', nullable: true })
	ownerId: number | null;

	@Column({ type: 'enum', enum: TableConfigScope, default: TableConfigScope.USER })
	scope: TableConfigScope;

	@Column({ type: 'json' })
	columns: SettingColumnConfig[];

	@Column()
	source: string;

	@CreateDateColumn() createdAt: Date;
	@UpdateDateColumn() updatedAt: Date;
}
