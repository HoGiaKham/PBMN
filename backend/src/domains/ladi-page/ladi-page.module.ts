import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { ApproveLadiPageUseCase } from "./application/use-cases/approve-ladi-page.usecase";
import { CreateLadiPageUseCase } from "./application/use-cases/create-ladi-page.usecase";
import { DeleteLadiPageUseCase } from "./application/use-cases/delete-ladi-page.usecase";
import { FindAllLadiPagesUseCase } from "./application/use-cases/find-all-ladi-pages.usecase";
import { FindLadiPageByIdUseCase } from "./application/use-cases/find-ladi-page-by-id.usecase";
import { FindLadiPagesUseCase } from "./application/use-cases/find-ladi-pages.usecase";
import { RequestApprovalLadiPageUseCase } from "./application/use-cases/request-approval-ladi-page.usecase";
import { UpdateLadiPageUseCase } from "./application/use-cases/update-ladi-page.usecase";
import { LadiPageEntity } from "./domain/entities/ladi-page.entity";
import { LadiPageRepository } from "./domain/repositories/ladi-page.repository";
import { LADI_PAGE_REPOSITORY_TOKEN } from "./domain/repositories/ladi-page.repository.interface";
import { LadiPageController } from "./interface/controllers/ladi-page.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([LadiPageEntity]),
    ProducersModule,
    NotificationsModule,
  ],
  controllers: [LadiPageController],
  providers: [
    {
      provide: LADI_PAGE_REPOSITORY_TOKEN,
      useClass: LadiPageRepository,
    },
    FindLadiPagesUseCase,
    FindAllLadiPagesUseCase,
    FindLadiPageByIdUseCase,
    CreateLadiPageUseCase,
    UpdateLadiPageUseCase,
    DeleteLadiPageUseCase,
    ApproveLadiPageUseCase,
    RequestApprovalLadiPageUseCase,
  ],
  exports: [
    LADI_PAGE_REPOSITORY_TOKEN,
    FindLadiPageByIdUseCase,
  ],
})
export class LadiPageModule { }

