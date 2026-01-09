import { Module } from "@nestjs/common";
import { AccountingVatInvoiceEntity } from "./domain/entities/accounting-vat-invoice.entity";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AccountingController } from "./interface/controllers/accounting.controller";
import { CreateManualVatInvoiceUseCase } from "./application/use-cases/vat-invoices/create-manual-vat-invoice.usecase";
import { CreateAccountingFlowUseCase } from "./application/use-cases/accounting-flow/create-accounting-flow.usecase";
import { GetAccountingFlowBySourceConfigUseCase } from "./application/use-cases/accounting-flow/get-accounting-flow-by-source.usecase";
import { UpdateAccountingFlowUseCase } from "./application/use-cases/accounting-flow/update-accounting-flow.usecase";
import { DisableAccountingFlowUseCase } from "./application/use-cases/accounting-flow/disable-accounting-flow.usecase";
import { ListAccountingFlowsUseCase } from "./application/use-cases/accounting-flow/list-accounting-flows.usecase";
import { AccountingIntegrationFlowController } from "./interface/controllers/accounting-flow.controller";
import { AccountingIntegrationFlowEntity } from "./domain/entities/accounting-integration-flow.entity";
import { OrderEntity } from "../orders/domain/entities/order.entity";
import { IntegrationConfigEntity } from "../integration-config/domain/entities/integration-config.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AccountingVatInvoiceEntity,
      AccountingIntegrationFlowEntity,
      OrderEntity,
      IntegrationConfigEntity,
    ]),

  ],
  controllers: [
    AccountingController,
    AccountingIntegrationFlowController,
  ],
  providers: [
    CreateManualVatInvoiceUseCase,

    CreateAccountingFlowUseCase,
    GetAccountingFlowBySourceConfigUseCase,
    UpdateAccountingFlowUseCase,
    DisableAccountingFlowUseCase,
    ListAccountingFlowsUseCase,
  ],
  exports: [],
})
export class AccountingModule { }
