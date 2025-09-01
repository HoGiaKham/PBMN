import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TableConfigController } from "./table-config.controller";
import { TableConfigService } from "./table-config.service";
import { ColumnGroup } from "./entities/column-group.entity";
import { ColumnDef } from "./entities/column.entity";
import { TableConfig } from "./entities/table-config.entity";
import { TableConfigActive } from "./entities/table-config-active.entity";
import { ColumnsController } from "./columns.controller";
import { ColumnGroupsController } from "./column-groups.controller";
import { ColumnsService } from "./columns.service";
import { ColumnGroupsService } from "./column-groups.service";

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
  providers: [TableConfigService, ColumnsService, ColumnGroupsService],
  exports: [TableConfigService, ColumnsService, ColumnGroupsService],
})
export class TableConfigModule {}
