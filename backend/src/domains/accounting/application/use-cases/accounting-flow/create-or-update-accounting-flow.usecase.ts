import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { IntegrationProvider, IntegrationType } from "src/shared/enums/integration.enums";
import { Repository, In } from "typeorm";

@Injectable()
export class CreateOrUpdateAccountingFlowUseCase {
	constructor(
		@InjectRepository(AccountingIntegrationFlowEntity)
		private readonly flowRepo: Repository<AccountingIntegrationFlowEntity>,
	) { }

	async execute(input: {
		sourceConfigId?: string | null;
		sourceType?: IntegrationType | null;
		sourceProvider?: IntegrationProvider | null;
		targetConfigId?: string | null;
		targetType?: IntegrationType;
		targetProvider?: IntegrationProvider | null;
		metadata?: any;
		isActive?: boolean;
		isDefault?: boolean;
	}): Promise<AccountingIntegrationFlowEntity | null> {
		// Xử lý isDefault flow
		const isDefault = input.isDefault === true;

		// Tìm flow hiện có
		let existingFlow: AccountingIntegrationFlowEntity | null = null;
		if (isDefault) {
			// Nếu là default flow, tìm flow có isDefault = true
			existingFlow = await this.flowRepo.findOne({
				where: { isDefault: true },
			});
		} else if (input.sourceConfigId) {
			// Nếu không phải default, tìm theo sourceConfigId
			existingFlow = await this.flowRepo.findOne({
				where: { sourceConfigId: input.sourceConfigId },
			});
		}

		// Nếu targetConfigId null, xóa flow nếu tồn tại
		if (input.targetConfigId === null) {
			if (existingFlow) {
				await this.flowRepo.delete(existingFlow.id);
			}
			return null;
		}

		// Nếu set isDefault = true, đảm bảo chỉ có 1 default flow (set các flow khác thành false)
		if (isDefault) {
			// Tìm tất cả các flow có isDefault = true
			const defaultFlows = await this.flowRepo.find({
				where: { isDefault: true },
			});
			
			// Set tất cả các flow khác thành isDefault = false (trừ flow hiện tại nếu đang update)
			const flowIdsToUpdate = defaultFlows
				.filter(f => !existingFlow || f.id !== existingFlow.id)
				.map(f => f.id);
			
			if (flowIdsToUpdate.length > 0) {
				await this.flowRepo.update(
					{ id: In(flowIdsToUpdate) },
					{ isDefault: false },
				);
			}
		}

		if (existingFlow) {
			// Update existing flow
			const updateData: Partial<AccountingIntegrationFlowEntity> = {};
			
			if (input.targetConfigId !== undefined) {
				updateData.targetConfigId = input.targetConfigId;
			}
			if (input.targetProvider !== undefined) {
				updateData.targetProvider = input.targetProvider || undefined;
			}
			if (input.targetType !== undefined) {
				updateData.targetType = input.targetType || IntegrationType.ACCOUNTING;
			}
			if (input.metadata !== undefined) {
				updateData.metadata = input.metadata || existingFlow.metadata;
			}
			if (input.isActive !== undefined) {
				updateData.isActive = input.isActive;
			}
			if (input.isDefault !== undefined) {
				updateData.isDefault = input.isDefault;
			}
			if (input.sourceConfigId !== undefined) {
				updateData.sourceConfigId = input.sourceConfigId || null;
			}
			if (input.sourceType !== undefined) {
				updateData.sourceType = input.sourceType || null;
			}
			if (input.sourceProvider !== undefined) {
				updateData.sourceProvider = input.sourceProvider || null;
			}

			await this.flowRepo.update(existingFlow.id, updateData);
			return this.flowRepo.findOneBy({ id: existingFlow.id });
		} else {
			// Create new flow
			if (!input.targetType || !input.targetProvider || !input.targetConfigId) {
				throw new Error("Missing required fields for creating new flow");
			}

			// Validate: nếu không phải default flow, sourceConfigId là bắt buộc
			if (!isDefault && !input.sourceConfigId) {
				throw new Error("sourceConfigId is required when isDefault is false");
			}

			const flow = this.flowRepo.create({
				sourceType: input.sourceType || null,
				sourceProvider: input.sourceProvider || null,
				sourceConfigId: input.sourceConfigId || null,
				targetType: input.targetType,
				targetProvider: input.targetProvider,
				targetConfigId: input.targetConfigId,
				metadata: input.metadata,
				isActive: input.isActive !== undefined ? input.isActive : true,
				isDefault: isDefault,
			});

			await this.flowRepo.save(flow);
			return flow;
		}
	}
}
