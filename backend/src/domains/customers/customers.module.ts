import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CreateCustomerUseCase } from "./application/use-cases/create-customer.usecase";
import { DeleteCustomerUseCase } from "./application/use-cases/delete-customer.usecase";
import { FindCustomerByIdUseCase } from "./application/use-cases/find-customer-by-id.usecase";
import { FindCustomersUseCase } from "./application/use-cases/find-customers.usecase";
import { FindOrCreateCustomerByPsidUseCase } from "./application/use-cases/find-or-create-customer-by-psid.usecase";
import { LookupCustomerUseCase } from "./application/use-cases/lookup-customer.usecase";
import { SyncCustomerFromOrderUseCase } from "./application/use-cases/sync-customer-from-order.usecase";
import { UpdateCustomerMetadataWithSourceUseCase } from "./application/use-cases/update-customer-metadata-with-source.usecase";
import { UpdateCustomerPhonesUseCase } from "./application/use-cases/update-customer-phones.usecase";
import { UpdateCustomerUseCase } from "./application/use-cases/update-customer.usecase";
import { CustomerEntity } from "./domain/entities/customer.entity";
import { CustomerRepository } from "./domain/repositories/customer.repository";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import { CustomersController } from "./interface/controllers/customers.controller";
 
@Module({
  imports: [TypeOrmModule.forFeature([CustomerEntity])],
  controllers: [CustomersController],
  providers: [
    {
      provide: CustomerRepositoryToken,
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
  ],
  exports: [
    CustomerRepositoryToken,
    // Export các use cases để các module khác có thể sử dụng
    FindCustomerByIdUseCase,
    FindOrCreateCustomerByPsidUseCase,
    SyncCustomerFromOrderUseCase,
    UpdateCustomerMetadataWithSourceUseCase,
    UpdateCustomerPhonesUseCase, 
  ],
})
export class CustomersModule {}
