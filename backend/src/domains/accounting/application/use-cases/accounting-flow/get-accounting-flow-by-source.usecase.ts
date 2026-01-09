import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingIntegrationFlowEntity } from "src/domains/accounting/domain/entities/accounting-integration-flow.entity";
import { Repository } from "typeorm";

@Injectable()
export class GetAccountingFlowBySourceConfigUseCase {
	constructor(
		@InjectRepository(AccountingIntegrationFlowEntity)
		private readonly flowRepo: Repository<AccountingIntegrationFlowEntity>,
	) { }

	async execute(sourceConfigId: string) {
		return this.flowRepo.findOne({
			where: {
				sourceConfigId,
				isActive: true,
			},
			order: {
				createdAt: "DESC",
			},
		});
	}
}
