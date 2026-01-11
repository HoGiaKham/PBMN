import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { IntegrationProvider, IntegrationType } from "src/shared/enums/integration.enums";
import { Repository } from "typeorm";

@Injectable()
export class CreateOrUpdateAccountingFlowUseCase {
	constructor(
		@InjectRepository(AccountingIntegrationFlowEntity)
		private readonly flowRepo: Repository<AccountingIntegrationFlowEntity>,
	) { }

	async execute(input: {
		sourceConfigId: string;
		sourceType?: IntegrationType;
		sourceProvider?: IntegrationProvider;
		targetConfigId?: string | null;
		targetType?: IntegrationType;
		targetProvider?: IntegrationProvider | null;
		metadata?: any;
		isActive?: boolean;
	}): Promise<AccountingIntegrationFlowEntity | null> {
		// Tìm flow hiện có theo sourceConfigId
		const existingFlow = await this.flowRepo.findOne({
			where: { sourceConfigId: input.sourceConfigId },
		});

		// Nếu targetConfigId null, xóa flow nếu tồn tại
		if (input.targetConfigId === null) {
			if (existingFlow) {
				await this.flowRepo.delete(existingFlow.id);
			}
			return null;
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

			await this.flowRepo.update(existingFlow.id, updateData);
			return this.flowRepo.findOneBy({ id: existingFlow.id });
		} else {
			// Create new flow
			if (!input.sourceType || !input.sourceProvider || !input.targetType || !input.targetProvider || !input.targetConfigId) {
				throw new Error("Missing required fields for creating new flow");
			}

			const flow = this.flowRepo.create({
				sourceType: input.sourceType,
				sourceProvider: input.sourceProvider,
				sourceConfigId: input.sourceConfigId,
				targetType: input.targetType,
				targetProvider: input.targetProvider,
				targetConfigId: input.targetConfigId,
				metadata: input.metadata,
				isActive: input.isActive !== undefined ? input.isActive : true,
			});

			await this.flowRepo.save(flow);
			return flow;
		}
	}
}
