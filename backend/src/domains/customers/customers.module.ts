import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CustomersService } from "./customers.service";
import { CustomersController } from "./customers.controller";
import { CustomerEntity } from "./entities/customer.entity";
import { CustomerRepository } from "./repositories/customer.repository";
import { CUSTOMER_REPOSITORY_TOKEN } from "./repositories/customer.repository.interface";
import { LookupCustomerUseCase } from "./application/use-cases/lookup-customer.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([CustomerEntity])],
  controllers: [CustomersController],
  providers: [
    CustomersService,
    {
      provide: CUSTOMER_REPOSITORY_TOKEN,
      useClass: CustomerRepository,
    },
    LookupCustomerUseCase,
  ],
  exports: [CustomersService, LookupCustomerUseCase],
})
export class CustomersModule {}
