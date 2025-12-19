import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";
import { ApproveLadiPageDto } from "../dto/approve-ladi-page.dto";

/**
 * Use case: Phê duyệt LadiPage (chuyển approved sang true)
 */
@Injectable()
export class ApproveLadiPageUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
    private readonly notifyUserUseCase: NotifyUserUseCase,
  ) {}

  async execute(
    id: string,
    dto: ApproveLadiPageDto,
    approvedBy: string,
  ): Promise<LadiPageEntity> {
    const ladiPage = await this.ladiPageRepository.findById(id);
    if (!ladiPage) {
      throw new NotFoundException(`LadiPage with id ${id} not found`);
    }
    // Check quyền: chỉ quản lý mới được approve
    if (!ladiPage.needApprove && !ladiPage.approved) {
      throw new BadRequestException("This LadiPage does not need approval");
    }

    // Check nếu đã tồn tại LadiPage khác với cùng link, flowId và isActive = true
    const conflictingPage =
      await this.ladiPageRepository.findActiveByLinkAndFlowId(
        ladiPage.link,
        dto.flowId,
        id,
      );

    if (conflictingPage) {
      throw new BadRequestException(
        `Đã tồn tại LadiPage khác với link "${ladiPage.link}" và flowId "${dto.flowId}" đang ở trạng thái hoạt động (isActive = true). Vui lòng vô hiệu hóa LadiPage đó trước khi phê duyệt LadiPage này.`,
      );
    }

    const result = await this.ladiPageRepository.approve(
      id,
      dto.flowId,
      approvedBy,
    );

    await this.notifyUserUseCase.execute(ladiPage.userId, {
      title: `LadiPage ${ladiPage.name} đã được phê duyệt`,
      content: `LadiPage ${ladiPage.name} đã được phê duyệt bởi ${approvedBy}`,
      type: NotificationType.INFO,
      status: NotificationStatus.SUCCESS,
    });

    return result;
  }
}
