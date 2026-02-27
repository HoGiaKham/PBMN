import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { GetStockIssuesUseCase } from "../../application/use-cases/get-stock-issues.usecase";
import { GetStockIssuesDto } from "../../application/dto/get-stock-issues.dto";

@Controller("inventory/stock-issues")
@UseGuards(JwtAuthGuard)
export class StockIssueController {
  constructor(
    private readonly getStockIssuesUseCase: GetStockIssuesUseCase
  ) {}

  @Get()
  async findAll(@Query() dto: GetStockIssuesDto) {
    return this.getStockIssuesUseCase.execute(dto);
  }
}