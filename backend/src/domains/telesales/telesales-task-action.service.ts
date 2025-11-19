import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ITelesalesTaskActionRepository } from "./repositories/telesales-task-action.repository.interface";
import { TelesalesTaskActionRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateTelesalesTaskActionDto } from "./dto/create-telesales-task-action.dto";
import { UpdateTelesalesTaskActionDto } from "./dto/update-telesales-task-action.dto";
import { GetTelesalesTaskActionDto } from "./dto/get-telesales-task-action.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { TelesalesTaskActionEntity } from "./entities/telesales-task-action.entity";
import { generateUniqueCode } from "src/shared/utils/slug.util";

@Injectable()
export class TelesalesTaskActionService {
  constructor(
    @Inject(TelesalesTaskActionRepositoryToken)
    private readonly actionRepository: ITelesalesTaskActionRepository,
  ) {}

  async findAll(
    dto: GetTelesalesTaskActionDto,
  ): Promise<PaginatedResult<TelesalesTaskActionEntity>> {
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

  async findById(id: string): Promise<TelesalesTaskActionEntity> {
    const action = await this.actionRepository.findById(id);
    if (!action) {
      throw new NotFoundException(`TelesalesTaskAction with id ${id} not found`);
    }
    return action;
  }

  async create(
    dto: CreateTelesalesTaskActionDto,
  ): Promise<TelesalesTaskActionEntity> {
    try {
      // Nếu không có code, tự động generate từ label
      let code = dto.code;
      if (!code) {
        code = await generateUniqueCode(dto.label, async (c: string) => {
          const existing = await this.actionRepository.findByCode(c);
          return !!existing;
        });
      } else {
        // Kiểm tra code đã tồn tại chưa
        const existing = await this.actionRepository.findByCode(code);
        if (existing) {
          throw new ConflictException(
            `Action with code ${code} already exists`,
          );
        }
      }

      // Kiểm tra label đã tồn tại chưa (case-insensitive)
      const allActions = await this.actionRepository.findAll({});
      const existingLabel = allActions.data.find(
        (a) => a.label.toLowerCase() === dto.label.toLowerCase(),
      );
      if (existingLabel) {
        throw new ConflictException(
          `Action with label "${dto.label}" already exists`,
        );
      }

      return await this.actionRepository.create({
        ...dto,
        code,
        isActive: dto.isActive ?? true,
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error(`Failed to create telesales task action: ${error.message}`);
    }
  }

  async update(
    id: string,
    dto: UpdateTelesalesTaskActionDto,
  ): Promise<TelesalesTaskActionEntity> {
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
      throw new NotFoundException(`TelesalesTaskAction with id ${id} not found`);
    }
  }
}

