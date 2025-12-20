import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { CreateTelesalesFlowDataUseCase } from "./application/use-cases/create-telesales-flow-data.usecase";
import { DeleteTelesalesFlowDataUseCase } from "./application/use-cases/delete-telesales-flow-data.usecase";
import { FindAllTelesalesFlowDataUseCase } from "./application/use-cases/find-all-telesales-flow-data.usecase";
import { FindTelesalesFlowDataByIdUseCase } from "./application/use-cases/find-telesales-flow-data-by-id.usecase";
import { FindTelesalesFlowDataUseCase } from "./application/use-cases/find-telesales-flow-data.usecase";
import { UpdateApproveStatusTelesalesFlowDataUseCase } from "./application/use-cases/update-approve-status-telesales-flow-data.usecase";
import { UpdateTelesalesFlowDataUseCase } from "./application/use-cases/update-telesales-flow-data.usecase";
import { TelesalesFlowDataEntity } from "./domain/entities/telesales-flow-data.entity";
import { TelesalesFlowDataRepository } from "./domain/repositories/telesales-flow-data.repository";
import { TELESALES_FLOW_DATA_REPOSITORY_TOKEN } from "./domain/repositories/telesales-flow-data.repository.interface";
import { TelesalesFlowDataController } from "./interface/controllers/telesales-flow-data.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([TelesalesFlowDataEntity]),
    ProducersModule,
    NotificationsModule,
  ],
  controllers: [TelesalesFlowDataController],
  providers: [
    {
      provide: TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
      useClass: TelesalesFlowDataRepository,
    },
    TelesalesFlowDataRepository,
    FindTelesalesFlowDataUseCase,
    FindAllTelesalesFlowDataUseCase,
    FindTelesalesFlowDataByIdUseCase,
    CreateTelesalesFlowDataUseCase,
    UpdateTelesalesFlowDataUseCase,
    DeleteTelesalesFlowDataUseCase,
    UpdateApproveStatusTelesalesFlowDataUseCase,
  ],
  exports: [
    TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
    TelesalesFlowDataRepository,
    FindTelesalesFlowDataByIdUseCase,
  ],
})
export class TelesalesFlowDataModule {}


