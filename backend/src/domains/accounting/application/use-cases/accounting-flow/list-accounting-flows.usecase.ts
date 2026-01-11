import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { Repository } from "typeorm";

@Injectable()
export class ListAccountingFlowsUseCase {
	constructor(
		@InjectRepository(AccountingIntegrationFlowEntity)
		private readonly flowRepo: Repository<AccountingIntegrationFlowEntity>,
	) { }

	async execute() {
		return this.flowRepo.find({
			relations: {
				sourceConfig: true,
				targetConfig: true,
			},
			order: { createdAt: "DESC" },
		});
	}
}
