import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { ITelesalesTaskActionRepository } from "../../domain/repositories/telesales-task-action.repository.interface";
import { TelesalesTaskActionRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateTelesalesTaskActionDto } from "../dto/create-telesales-task-action.dto";
import { TelesalesTaskActionEntity } from "../../domain/entities/telesales-task-action.entity";
import { generateUniqueCode } from "src/shared/utils/slug.util";

@Injectable()
export class CreateTelesalesTaskActionUseCase {
  constructor(
    @Inject(TelesalesTaskActionRepositoryToken)
    private readonly actionRepository: ITelesalesTaskActionRepository,
  ) {}

  /**
   * Execute use case: Tạo action mới
   */
  async execute(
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
      throw new Error(
        `Failed to create telesales task action: ${error.message}`,
      );
    }
  }
}
