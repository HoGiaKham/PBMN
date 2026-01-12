import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Patch,
	Post,
	Put,
	UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { IntegrationProvider, IntegrationType } from "src/shared/enums/integration.enums";
import { CreateOrUpdateAccountingFlowUseCase } from "../../application/use-cases/accounting-flow/create-or-update-accounting-flow.usecase";
import { DisableAccountingFlowUseCase } from "../../application/use-cases/accounting-flow/disable-accounting-flow.usecase";
import { DeleteAccountingFlowUseCase } from "../../application/use-cases/accounting-flow/delete-accounting-flow.usecase";
import { GetAccountingFlowBySourceConfigUseCase } from "../../application/use-cases/accounting-flow/get-accounting-flow-by-source.usecase";
import { ListAccountingFlowsUseCase } from "../../application/use-cases/accounting-flow/list-accounting-flows.usecase";

/**
 * Controller quản lý Accounting Integration Flow
 * Shipping (source) → Accounting (target)
 */
@Controller("accounting/flows")
@UseGuards(JwtAuthGuard)
export class AccountingIntegrationFlowController {
	constructor(
		private readonly createOrUpdateFlowUseCase: CreateOrUpdateAccountingFlowUseCase,
		private readonly getFlowBySourceUseCase: GetAccountingFlowBySourceConfigUseCase,
		private readonly disableFlowUseCase: DisableAccountingFlowUseCase,
		private readonly deleteFlowUseCase: DeleteAccountingFlowUseCase,
		private readonly listFlowsUseCase: ListAccountingFlowsUseCase,
	) { }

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
	 * Create or Update flow: Shipping → Accounting
	 * Nếu targetConfigId null thì xóa flow nếu tồn tại
	 * Tự động tìm flow theo sourceConfigId (hoặc isDefault), nếu có thì update, không thì create
	 *
	 * PUT /accounting/flows
	 */
	@Put()
	async createOrUpdate(
		@Body() body: {
			sourceConfigId?: string | null;
			sourceType?: IntegrationType | null;
			sourceProvider?: IntegrationProvider | null;
			targetConfigId?: string | null;
			targetType?: IntegrationType;
			targetProvider?: IntegrationProvider | null;
			metadata?: any;
			isActive?: boolean;
			isDefault?: boolean;
		},
	) {
		return this.createOrUpdateFlowUseCase.execute(body);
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

	/**
	 * Delete flow (hard delete)
	 *
	 * DELETE /accounting/flows/:id
	 */
	@Delete(":id")
	async delete(@Param("id") id: string) {
		await this.deleteFlowUseCase.execute(id);
		return { success: true };
	}
}
