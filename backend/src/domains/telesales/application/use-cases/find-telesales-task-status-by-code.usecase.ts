import {
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";

@Injectable()
export class FindTelesalesTaskStatusByCodeUseCase {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Execute use case: Lấy status theo code
   */
  async execute(code: string): Promise<TelesalesTaskStatusEntity> {
    const status = await this.statusRepository.findByCode(code);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with code ${code} not found`,
      );
    }
    return status;
  }
}

