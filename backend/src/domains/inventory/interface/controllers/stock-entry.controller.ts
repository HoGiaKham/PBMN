import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateStockEntryUseCase } from "../../application/use-cases/create-stock-entry.usecase";
import { CreateStockEntryDto } from "../../application/dto/create-stock-entry.dto";
import { FindAllStockEntriesUseCase } from "../../application/use-cases/find-all-stock-entries.usecase";
import { GetStockEntriesDto } from "../../application/dto/get-stock-entries.dto";

@Controller("inventory/entries")
@UseGuards(JwtAuthGuard)
export class StockEntryController {
  constructor(
    private readonly createUseCase: CreateStockEntryUseCase,
    private readonly findAllUseCase: FindAllStockEntriesUseCase 
  ) {}

  @Post()
  async create(@Body() dto: CreateStockEntryDto) {
    return this.createUseCase.execute(dto);
  }

  @Get()
  async findAll(@Query() query: GetStockEntriesDto) {
    return this.findAllUseCase.execute(query);
  }
}