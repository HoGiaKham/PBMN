import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CustomersController } from "./interface/controllers/customers.controller";
import { CustomerEntity } from "./domain/entities/customer.entity";
import { CustomerRepository } from "./domain/repositories/customer.repository";
import { CUSTOMER_REPOSITORY_TOKEN } from "./domain/repositories/customer.repository.interface";
import { LookupCustomerUseCase } from "./application/use-cases/lookup-customer.usecase";
import { FindCustomersUseCase } from "./application/use-cases/find-customers.usecase";
import { FindCustomerByIdUseCase } from "./application/use-cases/find-customer-by-id.usecase";
import { CreateCustomerUseCase } from "./application/use-cases/create-customer.usecase";
import { UpdateCustomerUseCase } from "./application/use-cases/update-customer.usecase";
import { DeleteCustomerUseCase } from "./application/use-cases/delete-customer.usecase";
import { FindOrCreateCustomerByPsidUseCase } from "./application/use-cases/find-or-create-customer-by-psid.usecase";
import { SyncCustomerFromOrderUseCase } from "./application/use-cases/sync-customer-from-order.usecase";
import { UpdateCustomerMetadataWithSourceUseCase } from "./application/use-cases/update-customer-metadata-with-source.usecase";
import { UpdateCustomerPhonesUseCase } from "./application/use-cases/update-customer-phones.usecase";
import { FindAndUpdateCustomerByPhonesOrPsidOrConversationIdUseCase } from "./application/use-cases/find-and-update-customer-by-phones-or-psid-or-conversation-id.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([CustomerEntity])],
  controllers: [CustomersController],
  providers: [
    {
      provide: CUSTOMER_REPOSITORY_TOKEN,
      useClass: CustomerRepository,
    },
    // CRUD use cases
    FindCustomersUseCase,
    FindCustomerByIdUseCase,
    CreateCustomerUseCase,
    UpdateCustomerUseCase,
    DeleteCustomerUseCase,
    // Special use cases
    LookupCustomerUseCase,
    FindOrCreateCustomerByPsidUseCase,
    SyncCustomerFromOrderUseCase,
    UpdateCustomerMetadataWithSourceUseCase,
    UpdateCustomerPhonesUseCase,
    FindAndUpdateCustomerByPhonesOrPsidOrConversationIdUseCase,
  ],
  exports: [
    CUSTOMER_REPOSITORY_TOKEN,
    // Export các use cases để các module khác có thể sử dụng
    FindCustomerByIdUseCase,
    FindOrCreateCustomerByPsidUseCase,
    SyncCustomerFromOrderUseCase,
    UpdateCustomerMetadataWithSourceUseCase,
    UpdateCustomerPhonesUseCase,
    FindAndUpdateCustomerByPhonesOrPsidOrConversationIdUseCase,
  ],
})
export class CustomersModule {}
