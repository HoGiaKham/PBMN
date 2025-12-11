import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";

@Injectable()
export class FindTelesalesTaskByIdUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
  ) {}

  /**
   * Execute use case: Tìm task theo ID
   */
  async execute(id: string): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }
    return task;
  }
}
