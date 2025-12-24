import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { BlacklistPhoneController } from "./interface/controllers/blacklist-phone.controller";
import { BlacklistPhoneEntity } from "./domain/entities/blacklist-phone.entity";
import { BlacklistPhoneRepository } from "./domain/repositories/blacklist-phone.repository";
import { BLACKLIST_PHONE_REPOSITORY_TOKEN } from "./domain/repositories/blacklist-phone.repository.interface";
import { FindBlacklistPhonesUseCase } from "./application/use-cases/find-blacklist-phones.usecase";
import { CreateBlacklistPhoneUseCase } from "./application/use-cases/create-blacklist-phone.usecase";
import { UpdateBlacklistPhoneUseCase } from "./application/use-cases/update-blacklist-phone.usecase";
import { DeleteBlacklistPhoneUseCase } from "./application/use-cases/delete-blacklist-phone.usecase";
import { CheckBlacklistPhonesUseCase } from "./application/use-cases/check-blacklist-phones.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([BlacklistPhoneEntity])],
  controllers: [BlacklistPhoneController],
  providers: [
    {
      provide: BLACKLIST_PHONE_REPOSITORY_TOKEN,
      useClass: BlacklistPhoneRepository,
    },
    // CRUD use cases
    FindBlacklistPhonesUseCase,
    CreateBlacklistPhoneUseCase,
    UpdateBlacklistPhoneUseCase,
    DeleteBlacklistPhoneUseCase,
    CheckBlacklistPhonesUseCase,
  ],
  exports: [BLACKLIST_PHONE_REPOSITORY_TOKEN, CheckBlacklistPhonesUseCase],
})
export class BlacklistModule {}
