import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FilterColumnDto } from "../../application/dto/filter-column.dto";
import { UpsertColumnDto } from "../../application/dto/upsert-column.dto";
import { FindAllColumnsUseCase } from "../../application/use-cases/find-all-columns.usecase";
import { FindOneColumnUseCase } from "../../application/use-cases/find-one-column.usecase";
import { CreateColumnUseCase } from "../../application/use-cases/create-column.usecase";
import { UpdateColumnUseCase } from "../../application/use-cases/update-column.usecase";
import { RemoveColumnUseCase } from "../../application/use-cases/remove-column.usecase";

@UseGuards(JwtAuthGuard)
@Controller("columns")
export class ColumnsController {
  constructor(
    private readonly findAllColumnsUseCase: FindAllColumnsUseCase,
    private readonly findOneColumnUseCase: FindOneColumnUseCase,
    private readonly createColumnUseCase: CreateColumnUseCase,
    private readonly updateColumnUseCase: UpdateColumnUseCase,
    private readonly removeColumnUseCase: RemoveColumnUseCase,
  ) {}

  @Get()
  getAll(@Query() query: FilterColumnDto) {
    return this.findAllColumnsUseCase.execute(query);
  }

  @Get(":id")
  getOne(@Param("id") id: string) {
    return this.findOneColumnUseCase.execute(id);
  }

  @Post()
  create(@Body() dto: UpsertColumnDto) {
    return this.createColumnUseCase.execute(dto);
  }

  @Put(":id")
  update(@Param("id") id: string, @Body() dto: UpsertColumnDto) {
    return this.updateColumnUseCase.execute(id, dto);
  }

  @Delete(":id")
  remove(@Param("id") id: string) {
    return this.removeColumnUseCase.execute(id);
  }
}

