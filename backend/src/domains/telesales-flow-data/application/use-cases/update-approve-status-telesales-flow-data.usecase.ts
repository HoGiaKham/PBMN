import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { NotificationProducer } from "src/interfaces/queue/producers/notification.producer";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";
import { TelesalesFlowDataEntity, TelesalesFlowDataType } from "../../domain/entities/telesales-flow-data.entity";
import {
  ITelesalesFlowDataRepository,
  TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
} from "../../domain/repositories/telesales-flow-data.repository.interface";
import { UpdateApproveStatusTelesalesFlowDataDto } from "../dto/update-approve-status-telesales-flow-data.dto";
import { ApproveStatus } from "src/shared/enums/telesales.enums";

/**
 * Use case: Cập nhật trạng thái phê duyệt TelesalesFlowData
 * Hỗ trợ: APPROVED, REJECTED, WAITING_APPROVAL
 */
@Injectable()
export class UpdateApproveStatusTelesalesFlowDataUseCase {
  constructor(
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly telesalesFlowDataRepository: ITelesalesFlowDataRepository,
    private readonly notifyUserUseCase: NotifyUserUseCase,
    private readonly notificationProducer: NotificationProducer,
  ) {}

  async execute(
    id: string,
    dto: UpdateApproveStatusTelesalesFlowDataDto,
    userId: string,
  ): Promise<TelesalesFlowDataEntity> {
    const telesalesFlowData = await this.telesalesFlowDataRepository.findById(id);
    if (!telesalesFlowData) {
      throw new NotFoundException(`TelesalesFlowData with id ${id} not found`);
    }

    const itemName = telesalesFlowData.name || (telesalesFlowData.type === TelesalesFlowDataType.LADI_PAGE ? "Ladi Page" : "Nguồn dữ liệu");

    // ============================================
    // VALIDATION THEO TỪNG TRẠNG THÁI
    // ============================================

    if (dto.approveStatus === ApproveStatus.WAITING_APPROVAL) {
      // Gửi yêu cầu duyệt: chỉ owner mới được gửi, và chỉ khi đang ở PENDING
      if (telesalesFlowData.userId !== userId) {
        throw new ForbiddenException(
          "You do not have permission to request approval for this TelesalesFlowData",
        );
      }
      if (telesalesFlowData.approveStatus !== ApproveStatus.PENDING) {
        throw new BadRequestException(
          "Chỉ có thể gửi yêu cầu duyệt khi đang ở trạng thái chưa duyệt",
        );
      }

      // Update status
      const result = await this.telesalesFlowDataRepository.update(id, {
        approveStatus: ApproveStatus.WAITING_APPROVAL,
      });

      // Gửi notification cho admin
      await this.notificationProducer.enqueueNotificationByPermission({
        permission: PERMISSIONS.MAIN_TELESALE_WORKFLOW,
        payload: {
          title: `Yêu cầu duyệt ${itemName} từ ${result.user.fullName || "nhân viên"}`,
          content: `Yêu cầu duyệt ${itemName} ${result.name || ""} của ${result.user.fullName}`,
          type: NotificationType.INFO,
          status: NotificationStatus.DEFAULT,
        },
      });

      return result;
    }

    if (dto.approveStatus === ApproveStatus.APPROVED) {
      // Phê duyệt: chỉ có thể approve khi đang ở WAITING_APPROVAL
      if (telesalesFlowData.approveStatus !== ApproveStatus.WAITING_APPROVAL) {
        throw new BadRequestException("This TelesalesFlowData does not need approval");
      }

      // Với ladi-page, check conflict nếu đã tồn tại link + flowId khác đang active và approved
      if (telesalesFlowData.type === TelesalesFlowDataType.LADI_PAGE && telesalesFlowData.metadata?.link) {
        const link = telesalesFlowData.metadata.link;
        if (!dto.flowId) {
          throw new BadRequestException("flowId is required when approving Ladi Page");
        }
        const conflictingData = await this.telesalesFlowDataRepository.findActiveByLinkAndFlowId(
          link,
          dto.flowId,
          id,
        );

        if (conflictingData) {
          throw new BadRequestException(
            `Đã tồn tại nguồn dữ liệu khác với link "${link}" và flowId "${dto.flowId}" đang ở trạng thái hoạt động. Vui lòng vô hiệu hóa nguồn dữ liệu đó trước khi phê duyệt nguồn dữ liệu này.`,
          );
        }
      }

      // Approve - flowId có thể undefined cho HOTLINE type
      const result = await this.telesalesFlowDataRepository.approve(
        id,
        dto.flowId || telesalesFlowData.flowId || undefined,
        userId,
      );

      // Gửi notification cho owner
      await this.notifyUserUseCase.execute(telesalesFlowData.userId, {
        title: `${itemName} đã được phê duyệt`,
        content: `${itemName} đã được phê duyệt bởi ${userId}`,
        type: NotificationType.INFO,
        status: NotificationStatus.SUCCESS,
      });

      return result;
    }

    if (dto.approveStatus === ApproveStatus.REJECTED) {
      // Từ chối: chỉ có thể reject khi đang ở APPROVED hoặc WAITING_APPROVAL
      if (telesalesFlowData.approveStatus === ApproveStatus.PENDING) {
        throw new BadRequestException("Cannot reject TelesalesFlowData that is already pending");
      }

      // Reject
      const result = await this.telesalesFlowDataRepository.reject(id);

      // Gửi notification cho owner
      await this.notifyUserUseCase.execute(telesalesFlowData.userId, {
        title: `${itemName} đã bị từ chối phê duyệt`,
        content: `${itemName} đã bị từ chối phê duyệt bởi ${userId}`,
        type: NotificationType.INFO,
        status: NotificationStatus.DEFAULT,
      });

      return result;
    }

    // Không cho phép set về PENDING trực tiếp
    throw new BadRequestException(`Cannot set approveStatus to ${dto.approveStatus}`);
  }
}

