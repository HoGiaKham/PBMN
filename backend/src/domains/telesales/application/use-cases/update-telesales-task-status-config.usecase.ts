import {
  Injectable,
  NotFoundException,
  ConflictException,
  Inject,
} from "@nestjs/common";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { UpdateTelesalesTaskStatusDto } from "../dto/update-telesales-task-status.dto";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";

@Injectable()
export class UpdateTelesalesTaskStatusConfigUseCase {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Execute use case: Cập nhật cấu hình status (code, label, isActive, metadata)
   */
  async execute(
    id: string,
    dto: UpdateTelesalesTaskStatusDto,
  ): Promise<TelesalesTaskStatusEntity> {
    const status = await this.statusRepository.findById(id);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with id ${id} not found`,
      );
    }

    try {
      // Nếu update code, kiểm tra code mới có trùng với status khác không
      if (dto.code && dto.code !== status.code) {
        const existing = await this.statusRepository.findByCode(dto.code);
        if (existing) {
          throw new ConflictException(
            `Status with code ${dto.code} already exists`,
          );
        }
      }

      // Nếu update label, kiểm tra label mới có trùng với status khác không
      if (dto.label && dto.label.toLowerCase() !== status.label.toLowerCase()) {
        const newLabel = dto.label; // Store to help TypeScript type narrowing
        const allStatuses = await this.statusRepository.findAll({});
        const existingLabel = allStatuses.data.find(
          (s) =>
            s.id !== id && s.label.toLowerCase() === newLabel.toLowerCase(),
        );
        if (existingLabel) {
          throw new ConflictException(
            `Status with label "${newLabel}" already exists`,
          );
        }
      }

      return await this.statusRepository.update(id, dto);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error(`Failed to update status: ${error.message}`);
    }
  }
}

