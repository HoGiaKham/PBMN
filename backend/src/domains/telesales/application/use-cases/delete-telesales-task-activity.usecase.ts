import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";
import { TelesalesTaskActivityRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class DeleteTelesalesTaskActivityUseCase {
  constructor(
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
  ) {}

  /**
   * Execute use case: Xóa activity
   */
  async execute(id: string): Promise<void> {
    const activity = await this.activityRepository.findById(id);
    if (!activity) {
      throw new NotFoundException(
        `TelesalesTaskActivity with id ${id} not found`,
      );
    }

    await this.activityRepository.delete(id);
  }
}

