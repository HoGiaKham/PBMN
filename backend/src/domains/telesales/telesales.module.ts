import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TelesalesService } from "./telesales.service";
import { TelesalesController } from "./telesales.controller";
import { TelesalesTaskStatusService } from "./telesales-task-status.service";
import { TelesalesTaskStatusController } from "./telesales-task-status.controller";
import { TelesalesTaskActivityService } from "./telesales-task-activity.service";
import { TelesalesTaskActivityController } from "./telesales-task-activity.controller";
import { TelesalesTaskEntity } from "./entities/telesales-task.entity";
import { TelesalesTaskActivityEntity } from "./entities/telesales-task-activity.entity";
import { TelesalesTaskLogEntity } from "./entities/telesales-task-log.entity";
import { TelesalesTaskStatusEntity } from "./entities/telesales-task-status.entity";
import { TelesalesActionEntity } from "./entities/telesales-action.entity";
import { TelesalesTaskRepository } from "./repositories/telesales-task.repository";
import { TelesalesTaskActivityRepository } from "./repositories/telesales-task-activity.repository";
import { TelesalesTaskLogRepository } from "./repositories/telesales-task-log.repository";
import { TelesalesTaskStatusRepository } from "./repositories/telesales-task-status.repository";
import {
  TelesalesTaskRepositoryToken,
  TelesalesTaskActivityRepositoryToken,
  TelesalesTaskLogRepositoryToken,
  TelesalesTaskStatusRepositoryToken,
  TelesalesActionRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { User } from "../users/entities/user.entity";
import { CustomerEntity } from "../customers/entities/customer.entity";
import { TelesalesRoundRobinStateEntity } from "./entities/telesales-round-robin-state.entity";
import { TelesalesActionService } from "./telesales-action.service";
import { TelesalesActionController } from "./telesales-action.controller";
import { TelesalesActionRepository } from "./repositories/telesales-action.repository";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TelesalesTaskEntity,
      TelesalesTaskActivityEntity,
      TelesalesTaskLogEntity,
      TelesalesTaskStatusEntity,
      TelesalesActionEntity,
      TelesalesRoundRobinStateEntity,
      User,
      CustomerEntity,
    ]),
  ],
  controllers: [
    TelesalesController,
    TelesalesTaskStatusController,
    TelesalesTaskActivityController,
    TelesalesActionController,
  ],
  providers: [
    TelesalesService,
    TelesalesTaskStatusService,
    TelesalesTaskActivityService,
    TelesalesActionService,
    {
      provide: TelesalesTaskRepositoryToken,
      useClass: TelesalesTaskRepository,
    },
    {
      provide: TelesalesTaskActivityRepositoryToken,
      useClass: TelesalesTaskActivityRepository,
    },
    {
      provide: TelesalesTaskLogRepositoryToken,
      useClass: TelesalesTaskLogRepository,
    },
    {
      provide: TelesalesTaskStatusRepositoryToken,
      useClass: TelesalesTaskStatusRepository,
    },
    {
      provide: TelesalesActionRepositoryToken,
      useClass: TelesalesActionRepository,
    },
  ],
  exports: [TelesalesService, TelesalesTaskStatusService],
})
export class TelesalesModule {}
