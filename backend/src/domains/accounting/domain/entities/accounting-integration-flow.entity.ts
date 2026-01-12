import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import {
	IntegrationProvider,
	IntegrationType,
} from "src/shared/enums/integration.enums";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { AccountingTemplate } from "src/domains/integration-config/domain/types/provider-response.types";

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
		nullable: true,
	})
	sourceType?: IntegrationType | null; // SHIPPING (nullable when isDefault = true)

	@Column({
		type: "enum",
		enum: IntegrationProvider,
		name: "source_provider",
		nullable: true,
	})
	sourceProvider?: IntegrationProvider | null;

	@Column({
		type: "uuid",
		name: "source_config_id",
		nullable: true,
	})
	sourceConfigId?: string | null;

	/**
	 * JOIN tới IntegrationConfig (SOURCE)
	 */
	@ManyToOne(() => IntegrationConfigEntity, { eager: false, nullable: true })
	@JoinColumn({ name: "source_config_id" })
	sourceConfig?: IntegrationConfigEntity | null;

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
	 * Flag để đánh dấu flow mặc định
	 * - Khi isDefault = true, sourceConfigId có thể null (dùng cho các sourceConfig chưa được cấu hình)
	 * - Chỉ có 1 flow với isDefault = true trong hệ thống
	 */
	@Column({
		type: "boolean",
		default: false,
		name: "is_default",
	})
	isDefault: boolean;

	/**
	 * Metadata cho flow
	 * - templateId: ID của template được chọn từ accounting provider (MISA, etc.)
	 * - templateCode: Code của template
	 * - templateName: Tên template
	 */
	@Column({
		type: "jsonb",
		nullable: true,
		name: "metadata",
	})
	metadata?: {
		template?: AccountingTemplate;
	};
}
