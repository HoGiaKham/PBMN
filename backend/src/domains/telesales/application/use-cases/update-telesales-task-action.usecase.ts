import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ITelesalesTaskActionRepository } from "../../domain/repositories/telesales-task-action.repository.interface";
import { TelesalesTaskActionRepositoryToken } from "src/shared/tokens/di.tokens";
import { UpdateTelesalesTaskActionDto } from "../dto/update-telesales-task-action.dto";
import { TelesalesTaskActionEntity } from "../../domain/entities/telesales-task-action.entity";

@Injectable()
export class UpdateTelesalesTaskActionUseCase {
  constructor(
    @Inject(TelesalesTaskActionRepositoryToken)
    private readonly actionRepository: ITelesalesTaskActionRepository,
  ) {}

  /**
   * Execute use case: Cập nhật action
   */
  async execute(
    id: string,
    dto: UpdateTelesalesTaskActionDto,
  ): Promise<TelesalesTaskActionEntity> {
    await this.ensureActionExists(id);
    return this.actionRepository.update(id, dto);
  }

  private async ensureActionExists(id: string) {
    const action = await this.actionRepository.findById(id);
    if (!action) {
      throw new NotFoundException(
        `TelesalesTaskAction with id ${id} not found`,
      );
    }
  }
}
