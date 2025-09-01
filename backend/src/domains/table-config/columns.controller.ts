// src/features/columns/controllers/columns.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { ColumnsService } from "./columns.service";
import { FilterColumnDto } from "./dto/filter-column.dto";
import { UpsertColumnDto } from "./dto/upsert-column.dto";
// import { JwtAuthGuard } from "@/auth/guards/jwt-auth.guard"

@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
@UseGuards(JwtAuthGuard)
@Controller("columns")
export class ColumnsController {
  constructor(private readonly service: ColumnsService) {}

  @Get()
  getAll(@Query() query: FilterColumnDto) {
    return this.service.findAll(query);
  }

  @Get(":id")
  getOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post()
  create(@Body() dto: UpsertColumnDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpsertColumnDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
