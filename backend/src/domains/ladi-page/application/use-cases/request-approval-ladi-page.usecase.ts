import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";
import { NotificationProducer } from "src/interfaces/queue/producers/notification.producer";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { PERMISSIONS } from "src/shared/value-objects/permission.contants";

/**
 * Use case: Gửi yêu cầu duyệt LadiPage (cập nhật needApprove = true)
 */
@Injectable()
export class RequestApprovalLadiPageUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,

    private readonly notificationProducer: NotificationProducer,
  ) {}

  async execute(id: string, userId: string): Promise<LadiPageEntity> {
    const ladiPage = await this.ladiPageRepository.findById(id);
    if (!ladiPage) {
      throw new NotFoundException(`LadiPage with id ${id} not found`);
    }

    // Check quyền: chỉ owner mới được gửi yêu cầu duyệt
    if (ladiPage.userId !== userId) {
      throw new ForbiddenException(
        "You do not have permission to request approval for this LadiPage",
      );
    }

    const result = await this.ladiPageRepository.update(id, {
      needApprove: true,
    });

    await this.notificationProducer.enqueueNotificationByPermission({
      permission: PERMISSIONS.MAIN_ACCOUNT,
      payload: {
        title: `Yêu cầu duyệt LadiPage từ ${result.user.fullName || "nhân viên"}`,
        content: `Yêu cầu duyệt LadiPage ${result.name} của ${result.user.fullName}`,
        type: NotificationType.INFO,
        status: NotificationStatus.DEFAULT,
      },
    });

    return result;
  }
}
