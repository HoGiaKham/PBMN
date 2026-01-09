import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import {
	IntegrationProvider,
	IntegrationType,
} from "src/shared/enums/integration.enums";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";

/**
 * Entity quản lý flow tích hợp:
 * Shipping (source) → Accounting (target)
 */
@Entity("accounting_integration_flows")
@Index(["sourceConfigId", "isActive"])
@Index(["targetConfigId", "isActive"])
@Index(["sourceProvider", "targetProvider"])
export class AccountingIntegrationFlowEntity extends BaseSnowflakeEntity {
	/* ================== SOURCE ================== */

	@Column({
		type: "enum",
		enum: IntegrationType,
		name: "source_type",
	})
	sourceType: IntegrationType; // SHIPPING

	@Column({
		type: "enum",
		enum: IntegrationProvider,
		name: "source_provider",
	})
	sourceProvider: IntegrationProvider;

	@Column({
		type: "uuid",
		name: "source_config_id",
	})
	sourceConfigId: string;

	/**
	 * JOIN tới IntegrationConfig (SOURCE)
	 */
	@ManyToOne(() => IntegrationConfigEntity, { eager: false })
	@JoinColumn({ name: "source_config_id" })
	sourceConfig: IntegrationConfigEntity;

	/* ================== TARGET ================== */

	@Column({
		type: "enum",
		enum: IntegrationType,
		name: "target_type",
	})
	targetType: IntegrationType; // ACCOUNTING

	@Column({
		type: "enum",
		enum: IntegrationProvider,
		name: "target_provider",
	})
	targetProvider: IntegrationProvider;

	@Column({
		type: "uuid",
		name: "target_config_id",
	})
	targetConfigId: string;

	/**
	 * JOIN tới IntegrationConfig (TARGET)
	 */
	@ManyToOne(() => IntegrationConfigEntity, { eager: false })
	@JoinColumn({ name: "target_config_id" })
	targetConfig: IntegrationConfigEntity;

	/* ================== FLOW CONFIG ================== */

	@Column({
		type: "boolean",
		default: true,
		name: "is_active",
	})
	isActive: boolean;

	/**
	 * Metadata cho flow
	 */
	@Column({
		type: "jsonb",
		nullable: true,
		name: "metadata",
	})
	metadata?: {
		description?: string;

		mapping?: {
			invoiceType?: number;
			autoPublish?: boolean;
			defaultCurrency?: string;
		};

		behavior?: {
			createInvoiceOn?: "DELIVERED" | "PAID" | "MANUAL";
			retryOnFail?: boolean;
			maxRetry?: number;
		};

		version?: number;
	};
}
