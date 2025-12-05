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
import { CustomersService } from "./customers.service";
import { CreateCustomerDto } from "./dto/create-customer.dto";
import { UpdateCustomerDto } from "./dto/update-customer.dto";
import { GetCustomerDto } from "./dto/get-customer.dto";
import { LookupCustomerDto } from "./dto/lookup-customer.dto";
import { LookupCustomerUseCase } from "./application/use-cases/lookup-customer.usecase";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";

@Controller("customers")
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly lookupCustomerUseCase: LookupCustomerUseCase,
  ) {}

  @Get()
  async findAll(@Query() dto: GetCustomerDto) {
    return this.customersService.findAll(dto);
  }

  @Get(":id")
  async findById(@Param("id") id: string) {
    return this.customersService.findById(id);
  }

  @Post()
  async create(@Body() dto: CreateCustomerDto) {
    return this.customersService.create(dto);
  }

  @Put(":id")
  async update(@Param("id") id: string, @Body() dto: UpdateCustomerDto) {
    return this.customersService.update(id, dto);
  }

  @Delete(":id")
  async delete(@Param("id") id: string) {
    await this.customersService.delete(id);
    return { success: true };
  }

  /**
   * Lookup customers theo số điện thoại
   * Tìm kiếm các customer có số điện thoại gần giống
   */
  @Post("lookup")
  async lookup(@Body() dto: LookupCustomerDto) {
    return this.lookupCustomerUseCase.execute(dto);
  }
}
