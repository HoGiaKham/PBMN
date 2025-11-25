import {
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ITelesalesTaskStatusRepository } from "../../domain/repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class DeleteTelesalesTaskStatusUseCase {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Execute use case: Xóa status
   */
  async execute(id: string): Promise<void> {
    const status = await this.statusRepository.findById(id);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with id ${id} not found`,
      );
    }

    // TODO: Có thể thêm validation để không cho xóa status đang được sử dụng
    // (kiểm tra xem có task nào đang dùng status này không)

    await this.statusRepository.delete(id);
  }
}

