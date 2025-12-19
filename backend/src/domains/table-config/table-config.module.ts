import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TableConfigController } from "./interface/controllers/table-config.controller";
import { ColumnsController } from "./interface/controllers/columns.controller";
import { ColumnGroupsController } from "./interface/controllers/column-groups.controller";
import { ColumnGroup } from "./domain/entities/column-group.entity";
import { ColumnDef } from "./domain/entities/column.entity";
import { TableConfig } from "./domain/entities/table-config.entity";
import { TableConfigActive } from "./domain/entities/table-config-active.entity";
import { GetMetadataUseCase } from "./application/use-cases/get-metadata.usecase";
import { GetAllConfigsUseCase } from "./application/use-cases/get-all-configs.usecase";
import { CreateConfigUseCase } from "./application/use-cases/create-config.usecase";
import { UpdateConfigUseCase } from "./application/use-cases/update-config.usecase";
import { DeleteConfigUseCase } from "./application/use-cases/delete-config.usecase";
import { GetAllowedConfigsUseCase } from "./application/use-cases/get-allowed-configs.usecase";
import { GetActiveConfigUseCase } from "./application/use-cases/get-active-config.usecase";
import { SetActiveConfigUseCase } from "./application/use-cases/set-active-config.usecase";
import { FindAllColumnsUseCase } from "./application/use-cases/find-all-columns.usecase";
import { FindOneColumnUseCase } from "./application/use-cases/find-one-column.usecase";
import { CreateColumnUseCase } from "./application/use-cases/create-column.usecase";
import { UpdateColumnUseCase } from "./application/use-cases/update-column.usecase";
import { RemoveColumnUseCase } from "./application/use-cases/remove-column.usecase";
import { FindAllColumnGroupsUseCase } from "./application/use-cases/find-all-column-groups.usecase";
import { FindOneColumnGroupUseCase } from "./application/use-cases/find-one-column-group.usecase";
import {
  IColumnGroupRepository,
  COLUMN_GROUP_REPOSITORY_TOKEN,
} from "./domain/repositories/column-group.repository.interface";
import { ColumnGroupRepository } from "./domain/repositories/column-group.repository";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ColumnGroup,
      ColumnDef,
      TableConfig,
      TableConfigActive,
    ]),
  ],
  controllers: [
    TableConfigController,
    ColumnsController,
    ColumnGroupsController,
  ],
  providers: [
    // Repository
    {
      provide: COLUMN_GROUP_REPOSITORY_TOKEN,
      useClass: ColumnGroupRepository,
    },
    // Use cases
    GetMetadataUseCase,
    GetAllConfigsUseCase,
    CreateConfigUseCase,
    UpdateConfigUseCase,
    DeleteConfigUseCase,
    GetAllowedConfigsUseCase,
    GetActiveConfigUseCase,
    SetActiveConfigUseCase,
    FindAllColumnsUseCase,
    FindOneColumnUseCase,
    CreateColumnUseCase,
    UpdateColumnUseCase,
    RemoveColumnUseCase,
    FindAllColumnGroupsUseCase,
    FindOneColumnGroupUseCase,
  ],
  exports: [COLUMN_GROUP_REPOSITORY_TOKEN],
})
export class TableConfigModule {}
