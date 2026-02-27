import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateWarehouseUseCase } from "../../application/use-cases/create-warehouse.usecase";
import { FindAllWarehousesUseCase } from "../../application/use-cases/find-all-warehouses.usecase";
import { FindWarehouseByIdUseCase } from "../../application/use-cases/find-warehouse-by-id.usecase";
import { UpdateWarehouseUseCase } from "../../application/use-cases/update-warehouse.usecase";
import { DeleteWarehouseUseCase } from "../../application/use-cases/delete-warehouse.usecase";
import { GetStocksByWarehouseUseCase } from "../../application/use-cases/get-stocks-by-warehouse.usecase";
import { CreateWarehouseDto } from "../../application/dto/create-warehouse.dto";
import { GetWarehousesDto } from "../../application/dto/get-warehouse.dto";
import { UpdateWarehouseDto } from "../../application/dto/update-warehouse.dto";

@Controller("warehouses")
@UseGuards(JwtAuthGuard)
export class WarehousesController {
  constructor(
    private readonly createWarehouseUseCase: CreateWarehouseUseCase,
    private readonly findAllWarehousesUseCase: FindAllWarehousesUseCase,
    private readonly findWarehouseByIdUseCase: FindWarehouseByIdUseCase,
    private readonly updateWarehouseUseCase: UpdateWarehouseUseCase,
    private readonly deleteWarehouseUseCase: DeleteWarehouseUseCase,
    private readonly getStocksByWarehouseUseCase: GetStocksByWarehouseUseCase,
  ) {}

  @Post()
  async create(@Body() dto: CreateWarehouseDto) {
    return this.createWarehouseUseCase.execute(dto);
  }

  @Get()
  async findAll(@Query() dto: GetWarehousesDto) {
    return this.findAllWarehousesUseCase.execute(dto);
  }

  @Get(":id")
  async findOne(@Param("id") id: string) {
    return this.findWarehouseByIdUseCase.execute(id);
  }

  @Get(":id/stocks")
  async getStocks(@Param("id") id: string) {
    return this.getStocksByWarehouseUseCase.execute(id);
  }

  @Put(":id")
  async update(@Param("id") id: string, @Body() dto: UpdateWarehouseDto) {
    return this.updateWarehouseUseCase.execute(id, dto);
  }

  @Delete(":id")
  async delete(@Param("id") id: string) {
    return this.deleteWarehouseUseCase.execute(id);
  }
}