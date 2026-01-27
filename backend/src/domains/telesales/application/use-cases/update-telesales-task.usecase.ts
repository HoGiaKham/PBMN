import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ensurePhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";
import {
  TelesalesTaskLogRepositoryToken,
  TelesalesTaskRepositoryToken,
  UserRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { TelesalesTaskLogMessage } from "../shared/constants/telesales-task-log-messages.constants";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskLogRepository } from "../../domain/repositories/telesales-task-log.repository.interface";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";
import { UpdateTelesalesTaskDto } from "../dto/update-telesales-task.dto";
import { IUserRepository } from "src/domains/users/domain/repositories/user.repository.interface";

@Injectable()
export class UpdateTelesalesTaskUseCase {
  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    @Inject(TelesalesTaskLogRepositoryToken)
    private readonly logRepository: ITelesalesTaskLogRepository,
    @Inject(UserRepositoryToken)
    private readonly userRepository: IUserRepository,
  ) {}

  /**
   * Execute use case: Cập nhật task
   */
  async execute(
    id: string,
    dto: UpdateTelesalesTaskDto,
    userId?: string | null,
  ): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(id);
    if (!task) {
      throw new NotFoundException(`TelesalesTask with id ${id} not found`);
    }

    // Kiểm tra task có thể được edit hay không
    if (task.isEditable === false) {
      throw new BadRequestException(
        "Task này không thể được chỉnh sửa vì đã bị khóa",
      );
    }

    // PhoneNumberVariants đã là array format
    const updateData: any = {
      ...dto,
      phones: dto.phones ? ensurePhoneNumberVariants(dto.phones) : undefined,
      updatedBy: userId || undefined,
    };

    // Nếu assignedUserId thay đổi, cập nhật assignedAt
    if (
      dto.assignedUserId !== undefined &&
      dto.assignedUserId !== task.assignedUserId
    ) {
      updateData.assignedAt = new Date();
    }

    const updatedTask = await this.taskRepository.update(id, updateData);

    // Ghi log cập nhật (chỉ khi có userId)
    if (userId) {
      // Xác định loại cập nhật để ghi log chi tiết
      const logDescriptions: string[] = [];

      if (
        dto.assignedUserId !== undefined &&
        dto.assignedUserId !== task.assignedUserId
      ) {
        if (
          dto.groupUserId !== undefined &&
          dto.groupUserId !== task.groupUserId
        ) {
          logDescriptions.push(
            TelesalesTaskLogMessage.ASSIGNEE_AND_GROUP_UPDATED,
          );
        } else {
          logDescriptions.push(TelesalesTaskLogMessage.ASSIGNEE_UPDATED);
        }
      } else if (
        dto.groupUserId !== undefined &&
        dto.groupUserId !== task.groupUserId
      ) {
        logDescriptions.push(TelesalesTaskLogMessage.GROUP_UPDATED);
      }

      if (
        dto.customerName !== undefined &&
        dto.customerName !== task.customerName
      ) {
        logDescriptions.push(TelesalesTaskLogMessage.CUSTOMER_INFO_UPDATED);
      }

      if (dto.phone !== undefined && dto.phone !== task.phone) {
        logDescriptions.push(TelesalesTaskLogMessage.PHONE_UPDATED);
      }

      if (dto.metadata !== undefined) {
        logDescriptions.push(TelesalesTaskLogMessage.METADATA_UPDATED);
      }

      if (
        dto.adsUserId !== undefined &&
        dto.adsUserId !== task.adsUserId
      ) {
        let adsLogMsg = "Cập nhật nhân viên quảng cáo";
        
        if (dto.adsUserId) {
            const newAdsUser = await this.userRepository.findById(dto.adsUserId);
            if (newAdsUser) {
                const newName = newAdsUser.fullName || newAdsUser.username;
                adsLogMsg += ` thành: ${newName}`;
            }
        } else {
            adsLogMsg += " (Bỏ gán)";
        }
        
        logDescriptions.push(adsLogMsg);
      }

      // Nếu không có thay đổi cụ thể nào, ghi log tổng quát
      const description =
        logDescriptions.length > 0
          ? logDescriptions.join(", ")
          : TelesalesTaskLogMessage.TASK_UPDATED;

      await this.logRepository.create({
        taskId: id,
        activityType: TelesalesActivityType.UPDATED,
        userId,
        description,
        metadata: { changes: dto },
      });
    }

    return updatedTask;
  }
}
