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
import { CreateEmployeeDto } from "../../application/dto/create-employee.dto";
import { UpdateEmployeeDto } from "../../application/dto/update-employee.dto";
import { GetEmployeeDto } from "../../application/dto/get-employee.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { EmployeeEntity } from "../../domain/entities/employee.entity";
import { FindEmployeesUseCase } from "../../application/use-cases/find-employees.usecase";
import { FindEmployeeByIdUseCase } from "../../application/use-cases/find-employee-by-id.usecase";
import { CreateEmployeeUseCase } from "../../application/use-cases/create-employee.usecase";
import { UpdateEmployeeUseCase } from "../../application/use-cases/update-employee.usecase";
import { DeleteEmployeeUseCase } from "../../application/use-cases/delete-employee.usecase";

@Controller("employees")
@UseGuards(JwtAuthGuard)
export class EmployeesController {
  constructor(
    private readonly findEmployeesUseCase: FindEmployeesUseCase,
    private readonly findEmployeeByIdUseCase: FindEmployeeByIdUseCase,
    private readonly createEmployeeUseCase: CreateEmployeeUseCase,
    private readonly updateEmployeeUseCase: UpdateEmployeeUseCase,
    private readonly deleteEmployeeUseCase: DeleteEmployeeUseCase,
  ) {}

  /**
   * Lấy danh sách employees với phân trang và filter
   * GET /employees?search=...&isActive=true&page=1&limit=20
   */
  @Get()
  async findAll(
    @Query() dto: GetEmployeeDto,
  ): Promise<PaginatedResult<EmployeeEntity>> {
    return this.findEmployeesUseCase.execute(dto);
  }

  /**
   * Xem chi tiết employee
   * GET /employees/:id
   */
  @Get(":id")
  async findById(@Param("id") id: string): Promise<EmployeeEntity> {
    return this.findEmployeeByIdUseCase.execute(id);
  }

  /**
   * Tạo employee mới
   * POST /employees
   */
  @Post()
  async create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateEmployeeDto,
  ): Promise<EmployeeEntity> {
    return this.createEmployeeUseCase.execute(dto, userId);
  }

  /**
   * Cập nhật employee
   * PUT /employees/:id
   */
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateEmployeeDto,
  ): Promise<EmployeeEntity> {
    return this.updateEmployeeUseCase.execute(id, dto);
  }

  /**
   * Xóa employee
   * DELETE /employees/:id
   */
  @Delete(":id")
  async delete(
    @Param("id") id: string,
  ): Promise<{ success: boolean }> {
    await this.deleteEmployeeUseCase.execute(id);
    return { success: true };
  }
}
