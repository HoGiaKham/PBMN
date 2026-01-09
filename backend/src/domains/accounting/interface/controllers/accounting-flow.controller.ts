import {
	Body,
	Controller,
	Get,
	Param,
	Patch,
	Post,
	Put,
	UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { IntegrationProvider, IntegrationType } from "src/shared/enums/integration.enums";
import { CreateAccountingFlowUseCase } from "../../application/use-cases/accounting-flow/create-accounting-flow.usecase";
import { DisableAccountingFlowUseCase } from "../../application/use-cases/accounting-flow/disable-accounting-flow.usecase";
import { GetAccountingFlowBySourceConfigUseCase } from "../../application/use-cases/accounting-flow/get-accounting-flow-by-source.usecase";
import { ListAccountingFlowsUseCase } from "../../application/use-cases/accounting-flow/list-accounting-flows.usecase";
import { UpdateAccountingFlowUseCase } from "../../application/use-cases/accounting-flow/update-accounting-flow.usecase";

/**
 * Controller quản lý Accounting Integration Flow
 * Shipping (source) → Accounting (target)
 */
@Controller("accounting/flows")
@UseGuards(JwtAuthGuard)
export class AccountingIntegrationFlowController {
	constructor(
		private readonly createFlowUseCase: CreateAccountingFlowUseCase,
		private readonly getFlowBySourceUseCase: GetAccountingFlowBySourceConfigUseCase,
		private readonly updateFlowUseCase: UpdateAccountingFlowUseCase,
		private readonly disableFlowUseCase: DisableAccountingFlowUseCase,
		private readonly listFlowsUseCase: ListAccountingFlowsUseCase,
	) { }

	/**
	 * Tạo flow mới: Shipping → Accounting
	 *
	 * POST /accounting/flows
	 */
	@Post()
	async create(
		@Body() body: {
			sourceType: IntegrationType;
			sourceProvider: IntegrationProvider;
			sourceConfigId: string;

			targetType: IntegrationType;
			targetProvider: IntegrationProvider;
			targetConfigId: string;

			metadata?: any;
		},
	) {
		return this.createFlowUseCase.execute(body);
	}

	/**
	 * Lấy flow theo sourceConfigId
	 * Dùng khi xử lý shipment → accounting
	 *
	 * GET /accounting/flows/by-source/:sourceConfigId
	 */
	@Get("by-source/:sourceConfigId")
	async getBySource(
		@Param("sourceConfigId") sourceConfigId: string,
	) {
		return this.getFlowBySourceUseCase.execute(sourceConfigId);
	}

	/**
	 * Lấy danh sách tất cả flow
	 *
	 * GET /accounting/flows
	 */
	@Get()
	async list() {
		return this.listFlowsUseCase.execute();
	}

	/**
	 * Cập nhật flow
	 *
	 * PATCH /accounting/flows/:id
	 */
	@Put(":id")
	async update(
		@Param("id") id: string,
		@Body() body: {
			isActive?: boolean;
			metadata?: any;
			targetConfigId?: string;
			targetProvider?: IntegrationProvider;
		},
	) {
		return this.updateFlowUseCase.execute(id, body);
	}

	/**
	 * Disable flow (soft delete)
	 *
	 * PATCH /accounting/flows/:id/disable
	 */
	@Patch(":id/disable")
	async disable(@Param("id") id: string) {
		return this.disableFlowUseCase.execute(id);
	}
}
