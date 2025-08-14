import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TableConfigController } from './table-config.controller';
import { TableConfigService } from './table-config.service';
import { ColumnGroup } from './entities/column-group.entity';
import { ColumnDef } from './entities/column.entity';
import { TableConfig } from './entities/table-config.entity';
 
@Module({
  imports: [TypeOrmModule.forFeature([ColumnGroup, ColumnDef, TableConfig])],
  controllers: [TableConfigController],
  providers: [TableConfigService],
  exports: [TableConfigService],
})
export class TableConfigModule { }
