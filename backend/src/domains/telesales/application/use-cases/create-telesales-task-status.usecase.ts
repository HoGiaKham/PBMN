import {
  ConflictException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateTelesalesTaskStatusDto } from "../dto/create-telesales-task-status.dto";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";
import { generateUniqueCode } from "src/shared/utils/slug.util";

@Injectable()
export class CreateTelesalesTaskStatusUseCase {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Execute use case: Tạo status mới
   * Tự động generate code từ label nếu không có code
   */
  async execute(
    dto: CreateTelesalesTaskStatusDto,
  ): Promise<TelesalesTaskStatusEntity> {
    try {
      // Nếu không có code, tự động generate từ label
      let code = dto.code;
      if (!code) {
        code = await generateUniqueCode(dto.label, async (c: string) => {
          const existing = await this.statusRepository.findByCode(c);
          return !!existing;
        });
      } else {
        // Kiểm tra code đã tồn tại chưa
        const existing = await this.statusRepository.findByCode(code);
        if (existing) {
          throw new ConflictException(
            `Status with code ${code} already exists`,
          );
        }
      }

      // Kiểm tra label đã tồn tại chưa (case-insensitive)
      const allStatuses = await this.statusRepository.findAll({});
      const existingLabel = allStatuses.data.find(
        (s) => s.label.toLowerCase() === dto.label.toLowerCase(),
      );
      if (existingLabel) {
        throw new ConflictException(
          `Status with label "${dto.label}" already exists`,
        );
      }

      return await this.statusRepository.create({
        ...dto,
        code,
        isActive: dto.isActive ?? true,
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error(`Failed to create status: ${error.message}`);
    }
  }
}

