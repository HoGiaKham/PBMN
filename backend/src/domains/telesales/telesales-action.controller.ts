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
import { TelesalesActionService } from "./telesales-action.service";
import { CreateTelesalesActionDto } from "./dto/create-telesales-action.dto";
import { UpdateTelesalesActionDto } from "./dto/update-telesales-action.dto";
import { GetTelesalesActionDto } from "./dto/get-telesales-action.dto";
import { TelesalesActionEntity } from "./entities/telesales-action.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Controller("telesales-action")
@UseGuards(JwtAuthGuard)
export class TelesalesActionController {
  constructor(private readonly actionService: TelesalesActionService) {}

  @Get()
  async findAll(
    @Query() dto: GetTelesalesActionDto,
  ): Promise<PaginatedResult<TelesalesActionEntity>> {
    return this.actionService.findAll(dto);
  }

  @Get(":id")
  async findById(@Param("id") id: string): Promise<TelesalesActionEntity> {
    return this.actionService.findById(id);
  }

  @Post()
  async create(
    @Body() dto: CreateTelesalesActionDto,
  ): Promise<TelesalesActionEntity> {
    return this.actionService.create(dto);
  }

  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateTelesalesActionDto,
  ): Promise<TelesalesActionEntity> {
    return this.actionService.update(id, dto);
  }

  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    await this.actionService.delete(id);
    return { success: true };
  }
}


