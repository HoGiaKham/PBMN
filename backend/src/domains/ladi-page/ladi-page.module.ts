import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { LadiPageController } from "./interface/controllers/ladi-page.controller";
import { LadiPageEntity } from "./domain/entities/ladi-page.entity";
import { LadiPageRepository } from "./domain/repositories/ladi-page.repository";
import { LADI_PAGE_REPOSITORY_TOKEN } from "./domain/repositories/ladi-page.repository.interface";
import { FindLadiPagesUseCase } from "./application/use-cases/find-ladi-pages.usecase";
import { FindLadiPageByIdUseCase } from "./application/use-cases/find-ladi-page-by-id.usecase";
import { CreateLadiPageUseCase } from "./application/use-cases/create-ladi-page.usecase";
import { UpdateLadiPageUseCase } from "./application/use-cases/update-ladi-page.usecase";
import { DeleteLadiPageUseCase } from "./application/use-cases/delete-ladi-page.usecase";
import { ApproveLadiPageUseCase } from "./application/use-cases/approve-ladi-page.usecase";
import { RequestApprovalLadiPageUseCase } from "./application/use-cases/request-approval-ladi-page.usecase";
import { FindAllLadiPagesUseCase } from "./application/use-cases/find-all-ladi-pages.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([LadiPageEntity])],
  controllers: [LadiPageController],
  providers: [
    {
      provide: LADI_PAGE_REPOSITORY_TOKEN,
      useClass: LadiPageRepository,
    },
    // CRUD use cases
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
    // Export các use cases để các module khác có thể sử dụng
    FindLadiPageByIdUseCase,
  ],
})
export class LadiPageModule {}

