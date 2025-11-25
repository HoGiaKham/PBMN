import {
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";

@Injectable()
export class FindTelesalesTaskStatusByIdUseCase {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Execute use case: Lấy status theo ID
   */
  async execute(id: string): Promise<TelesalesTaskStatusEntity> {
    const status = await this.statusRepository.findById(id);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with id ${id} not found`,
      );
    }
    return status;
  }
}

