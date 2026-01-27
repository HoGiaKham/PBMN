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
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateEmployeeFlowCommissionDto } from "../../application/dto/create-employee-flow-commission.dto";
import { UpdateEmployeeFlowCommissionDto } from "../../application/dto/update-employee-flow-commission.dto";
import { GetEmployeeFlowCommissionDto } from "../../application/dto/get-employee-flow-commission.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { EmployeeFlowCommissionEntity } from "../../domain/entities/employee-flow-commission.entity";
import { FindEmployeeFlowCommissionsUseCase } from "../../application/use-cases/employee-commission/find-employee-flow-commissions.usecase";
import { FindEmployeeFlowCommissionByIdUseCase } from "../../application/use-cases/employee-commission/find-employee-flow-commission-by-id.usecase";
import { CreateEmployeeFlowCommissionUseCase } from "../../application/use-cases/employee-commission/create-employee-flow-commission.usecase";
import { UpdateEmployeeFlowCommissionUseCase } from "../../application/use-cases/employee-commission/update-employee-flow-commission.usecase";
import { DeleteEmployeeFlowCommissionUseCase } from "../../application/use-cases/employee-commission/delete-employee-flow-commission.usecase";

@Controller("employee-flow-commissions")
@UseGuards(JwtAuthGuard)
export class EmployeeFlowCommissionController {
  constructor(
    private readonly findCommissionsUseCase: FindEmployeeFlowCommissionsUseCase,
    private readonly findCommissionByIdUseCase: FindEmployeeFlowCommissionByIdUseCase,
    private readonly createCommissionUseCase: CreateEmployeeFlowCommissionUseCase,
    private readonly updateCommissionUseCase: UpdateEmployeeFlowCommissionUseCase,
    private readonly deleteCommissionUseCase: DeleteEmployeeFlowCommissionUseCase,
  ) {}

  /**
   * Lấy danh sách employee flow commissions với phân trang và filter
   * GET /employee-flow-commissions?employeeId=...&flowId=...&isActive=true&page=1&limit=20
   */
  @Get()
  async findAll(
    @Query() dto: GetEmployeeFlowCommissionDto,
  ): Promise<PaginatedResult<EmployeeFlowCommissionEntity>> {
    return this.findCommissionsUseCase.execute(dto);
  }

  /**
   * Xem chi tiết employee flow commission
   * GET /employee-flow-commissions/:id
   */
  @Get(":id")
  async findById(@Param("id") id: string): Promise<EmployeeFlowCommissionEntity> {
    return this.findCommissionByIdUseCase.execute(id);
  }

  /**
   * Tạo employee flow commission mới
   * POST /employee-flow-commissions
   */
  @Post()
  async create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateEmployeeFlowCommissionDto,
  ): Promise<EmployeeFlowCommissionEntity> {
    return this.createCommissionUseCase.execute(dto, userId);
  }

  /**
   * Cập nhật employee flow commission
   * PUT /employee-flow-commissions/:id
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateEmployeeFlowCommissionDto,
  ): Promise<EmployeeFlowCommissionEntity> {
    return this.updateCommissionUseCase.execute(id, dto);
  }

  /**
   * Xóa employee flow commission
   * DELETE /employee-flow-commissions/:id
   */
  @Delete(":id")
  async delete(
    @Param("id") id: string,
  ): Promise<{ success: boolean }> {
    await this.deleteCommissionUseCase.execute(id);
    return { success: true };
  }
}
