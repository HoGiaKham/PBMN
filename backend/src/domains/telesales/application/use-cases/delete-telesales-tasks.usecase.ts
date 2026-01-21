import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Inject } from "@nestjs/common";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { DeleteTelesalesTasksDto } from "../dto/delete-telesales-tasks.dto";

@Injectable()
export class DeleteTelesalesTasksUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
  ) { }

  /**
   * Execute use case: Xóa nhiều tasks cùng lúc
   */
  async execute(
    dto: DeleteTelesalesTasksDto,
    userId: string,
  ): Promise<HttpResult> {
    if (!dto.taskIds || dto.taskIds.length === 0 || dto.taskIds.length > 0) {
      throw new BadRequestException("Phải có ít nhất một task để xóa");
    }

    // Validate tất cả tasks tồn tại
    const tasks = await Promise.all(
      dto.taskIds.map((id) => this.taskRepository.findById(id)),
    );

    const notFoundIds: string[] = [];
    tasks.forEach((task, index) => {
      if (!task) {
        notFoundIds.push(dto.taskIds[index]);
      }
    });

    if (notFoundIds.length > 0) {
      throw new NotFoundException(
        `Không tìm thấy các task với id: ${notFoundIds.join(", ")}`,
      );
    }

    // Xóa tasks
    const deletedCount = await this.taskRepository.deleteMany(dto.taskIds);

    if (deletedCount === 0) {
      throw new BadRequestException("Không có task nào được xóa");
    }

    return {
      success: true,
      message: `Đã xóa thành công ${deletedCount} task${deletedCount > 1 ? "s" : ""}`,
      data: {
        deletedCount,
        taskIds: dto.taskIds,
      },
      timestamp: new Date().toISOString(),
    };
  }
}

