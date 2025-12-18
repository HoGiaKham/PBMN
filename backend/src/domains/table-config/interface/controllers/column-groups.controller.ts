import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FilterGroupDto } from "../../application/dto/filter-group.dto";
import { FindAllColumnGroupsUseCase } from "../../application/use-cases/find-all-column-groups.usecase";
import { FindOneColumnGroupUseCase } from "../../application/use-cases/find-one-column-group.usecase";

@UseGuards(JwtAuthGuard)
@Controller("column-groups")
export class ColumnGroupsController {
  constructor(
    private readonly findAllColumnGroupsUseCase: FindAllColumnGroupsUseCase,
    private readonly findOneColumnGroupUseCase: FindOneColumnGroupUseCase,
  ) {}

  @Get()
  getAll(@Query() query: FilterGroupDto) {
    return this.findAllColumnGroupsUseCase.execute(query);
  }

  @Get(":id")
  getOne(@Param("id") id: string) {
    return this.findOneColumnGroupUseCase.execute(id);
  }
}

