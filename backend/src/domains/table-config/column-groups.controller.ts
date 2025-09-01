// src/features/columns/controllers/column-groups.controller.ts
import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ColumnGroupsService } from "./column-groups.service";
import { FilterGroupDto } from "./dto/filter-group.dto";
// import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard"

@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
@UseGuards(JwtAuthGuard)
@Controller("column-groups")
export class ColumnGroupsController {
  constructor(private readonly service: ColumnGroupsService) {}

  @Get()
  getAll(@Query() query: FilterGroupDto) {
    return this.service.findAll(query);
  }

  @Get(":id")
  getOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }
}
