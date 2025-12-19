import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import {
  TelesalesTaskRepositoryToken,
  TelesalesTaskLogRepositoryToken,
  UserRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { IUserRepository } from "../../../users/domain/repositories/user.repository.interface";
import { AddTaskNoteDto } from "../dto/add-task-note.dto";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import {
  TelesalesTaskLogMessage,
  formatLogMessage,
} from "../shared/constants/telesales-task-log-messages.constants";

@Injectable()
export class CreateTelesalesTaskNoteUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * Execute use case: Tạo note mới cho task
   */
  async execute(
    id: string,
    dto: AddTaskNoteDto,
    userId: string,
  ): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    // Lấy thông tin user để thêm vào note
    const user = await this.userRepository.findById(userId);

    const notes = task.notes || [];
    const newNote = {
      content: dto.content,
      createdAt: new Date().toISOString(),
      createdBy: userId,
      fullName: user?.fullName || undefined,
      username: user?.username || undefined,
    };

    notes.push(newNote);

    const updatedTask = await this.taskRepository.update(id, {
      notes,
      updatedBy: userId,
    });

    // Ghi log thêm note
    const notePreview =
      dto.content.substring(0, 100) + (dto.content.length > 100 ? "..." : "");
    await this.logRepository.create({
      taskId: id,
      activityType: TelesalesActivityType.NOTE_ADDED,
      userId,
      description: formatLogMessage(TelesalesTaskLogMessage.NOTE_ADDED, {
        note: notePreview,
      }),
    });

    return updatedTask;
  }
}
