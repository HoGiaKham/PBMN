import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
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
  ) {}

  async execute(id: string, dto: ApproveLadiPageDto, approvedBy: string): Promise<LadiPageEntity> {
    const ladiPage = await this.ladiPageRepository.findById(id);
      if (!ladiPage) {
        throw new NotFoundException(`LadiPage with id ${id} not found`);
    }
    // Check quyền: chỉ quản lý mới được approve
    if (!ladiPage.needApprove && !ladiPage.approved) {
      throw new BadRequestException("This LadiPage does not need approval");
    }
    return this.ladiPageRepository.approve(id, dto.flowId, approvedBy);
  }
}

