import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { IntegrationProvider, IntegrationType } from "src/shared/enums/integration.enums";
import { Repository } from "typeorm";

@Injectable()
export class CreateAccountingFlowUseCase {
	constructor(
		@InjectRepository(AccountingIntegrationFlowEntity)
		private readonly flowRepo: Repository<AccountingIntegrationFlowEntity>,
	) { }

	async execute(input: {
		sourceType: IntegrationType;
		sourceProvider: IntegrationProvider;
		sourceConfigId: string;

		targetType: IntegrationType;
		targetProvider: IntegrationProvider;
		targetConfigId: string;

		metadata?: any;
	}) {
		const flow = this.flowRepo.create({
			...input,
			isActive: true,
		});

		await this.flowRepo.save(flow);

		return flow;
	}
}
