import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { Repository } from "typeorm";

@Injectable()
export class UpdateAccountingFlowUseCase {
	constructor(
		@InjectRepository(AccountingIntegrationFlowEntity)
		private readonly flowRepo: Repository<AccountingIntegrationFlowEntity>,
	) { }

	async execute(
		flowId: string,
		input: Partial<AccountingIntegrationFlowEntity>,
	) {
		await this.flowRepo.update(flowId, input);
		return this.flowRepo.findOneBy({ id: flowId });
	}
}
