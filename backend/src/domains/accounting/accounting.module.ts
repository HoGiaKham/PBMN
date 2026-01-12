import { Module } from "@nestjs/common";
import { AccountingVatInvoiceEntity } from "./domain/entities/accounting-vat-invoice.entity";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AccountingController } from "./interface/controllers/accounting.controller";
import { CreateManualVatInvoiceUseCase } from "./application/use-cases/vat-invoices/create-manual-vat-invoice.usecase";
import { CreateOrUpdateAccountingFlowUseCase } from "./application/use-cases/accounting-flow/create-or-update-accounting-flow.usecase";
import { GetAccountingFlowBySourceConfigUseCase } from "./application/use-cases/accounting-flow/get-accounting-flow-by-source.usecase";
import { DisableAccountingFlowUseCase } from "./application/use-cases/accounting-flow/disable-accounting-flow.usecase";
import { DeleteAccountingFlowUseCase } from "./application/use-cases/accounting-flow/delete-accounting-flow.usecase";
import { ListAccountingFlowsUseCase } from "./application/use-cases/accounting-flow/list-accounting-flows.usecase";
import { AccountingIntegrationFlowController } from "./interface/controllers/accounting-flow.controller";
import { AccountingIntegrationFlowEntity } from "./domain/entities/accounting-integration-flow.entity";
import { OrderEntity } from "../orders/domain/entities/order.entity";
import { IntegrationConfigEntity } from "../integration-config/domain/entities/integration-config.entity";
import { ProductAccessoryEntity } from "../products/domain/entities/product-accessory.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AccountingVatInvoiceEntity,
      AccountingIntegrationFlowEntity,
      OrderEntity,
      ProductAccessoryEntity,
      IntegrationConfigEntity,
    ]),

  ],
  controllers: [
    AccountingController,
    AccountingIntegrationFlowController,
  ],
  providers: [
    CreateManualVatInvoiceUseCase,

    CreateOrUpdateAccountingFlowUseCase,
    GetAccountingFlowBySourceConfigUseCase,
    DisableAccountingFlowUseCase,
    DeleteAccountingFlowUseCase,
    ListAccountingFlowsUseCase,
  ],
  exports: [
    CreateManualVatInvoiceUseCase,
  ],
})
export class AccountingModule { }
