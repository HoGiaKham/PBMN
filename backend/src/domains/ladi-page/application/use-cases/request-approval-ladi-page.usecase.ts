import { Inject, Injectable, NotFoundException, ForbiddenException } from "@nestjs/common";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";

/**
 * Use case: Gửi yêu cầu duyệt LadiPage (cập nhật needApprove = true)
 */
@Injectable()
export class RequestApprovalLadiPageUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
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

    // Cập nhật needApprove = true
    return this.ladiPageRepository.update(id, {
      needApprove: true,
    });
  }
}

