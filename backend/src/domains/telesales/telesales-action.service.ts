import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ITelesalesActionRepository } from "./repositories/telesales-action.repository.interface";
import { TelesalesActionRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateTelesalesActionDto } from "./dto/create-telesales-action.dto";
import { UpdateTelesalesActionDto } from "./dto/update-telesales-action.dto";
import { GetTelesalesActionDto } from "./dto/get-telesales-action.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesActionEntity } from "./entities/telesales-action.entity";

@Injectable()
export class TelesalesActionService {
  constructor(
    @Inject(TelesalesActionRepositoryToken)
    private readonly actionRepository: ITelesalesActionRepository,
  ) {}

  async findAll(
    dto: GetTelesalesActionDto,
  ): Promise<PaginatedResult<TelesalesActionEntity>> {
    const result = await this.actionRepository.findAll({
      isActive: dto.isActive,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  async findById(id: string): Promise<TelesalesActionEntity> {
    const action = await this.actionRepository.findById(id);
    if (!action) {
      throw new NotFoundException(`TelesalesAction with id ${id} not found`);
    }
    return action;
  }

  async create(
    dto: CreateTelesalesActionDto,
  ): Promise<TelesalesActionEntity> {
    try {
      return await this.actionRepository.create({
        ...dto,
        isActive: dto.isActive ?? true,
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error(`Failed to create telesales action: ${error.message}`);
    }
  }

  async update(
    id: string,
    dto: UpdateTelesalesActionDto,
  ): Promise<TelesalesActionEntity> {
    await this.ensureActionExists(id);
    return this.actionRepository.update(id, dto);
  }

  async delete(id: string): Promise<void> {
    await this.ensureActionExists(id);
    await this.actionRepository.delete(id);
  }

  private async ensureActionExists(id: string) {
    const action = await this.actionRepository.findById(id);
    if (!action) {
      throw new NotFoundException(`TelesalesAction with id ${id} not found`);
    }
  }
}


