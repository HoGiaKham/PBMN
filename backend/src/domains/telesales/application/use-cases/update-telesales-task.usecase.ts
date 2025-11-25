import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import {
  TelesalesTaskRepositoryToken,
  TelesalesTaskLogRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { UpdateTelesalesTaskDto } from "../dto/update-telesales-task.dto";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import { ensurePhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";

@Injectable()
export class UpdateTelesalesTaskUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
  ) {}

  /**
   * Execute use case: Cập nhật task
   */
  async execute(
    id: string,
    dto: UpdateTelesalesTaskDto,
    userId?: string | null,
  ): Promise<TelesalesTaskEntity> {
    return this.updateTask(id, dto, userId);
  }

  /**
   * Cập nhật task
   */
  async updateTask(
    id: string,
    dto: UpdateTelesalesTaskDto,
    userId?: string | null,
  ): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    // PhoneNumberVariants đã là array format
    const updateData = {
      ...dto,
      phones: dto.phones ? ensurePhoneNumberVariants(dto.phones) : undefined,
      updatedBy: userId || undefined,
    };

    const updatedTask = await this.taskRepository.update(id, updateData);

    // Ghi log cập nhật (chỉ khi có userId)
    if (userId) {
      await this.logRepository.create({
        taskId: id,
        activityType: TelesalesActivityType.UPDATED,
        userId,
        description: "Task được cập nhật",
        metadata: { changes: dto },
      });
    }

    return updatedTask;
  }
}

