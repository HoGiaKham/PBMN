import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";
import { UpdateLadiPageDto } from "../dto/update-ladi-page.dto";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";

/**
 * Use case: Cập nhật LadiPage
 */
@Injectable()
export class UpdateLadiPageUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateLadiPageDto,
    userId: string,
  ): Promise<LadiPageEntity> {
    const ladiPage = await this.ladiPageRepository.findById(id);
    if (!ladiPage) {
      throw new NotFoundException(`LadiPage with id ${id} not found`);
    }

    // Check quyền: chỉ owner mới được update
    if (ladiPage.userId !== userId) {
      throw new ForbiddenException(
        "You do not have permission to update this LadiPage",
      );
    }

    // Logic: Nếu user set isActive về false, tự động set needApprove = true, approved = false, approveDate = null
    const updateData: Partial<LadiPageEntity> = { ...dto };
    
    if (dto.isActive === false && ladiPage.isActive === true) {
      // Nhân viên đang tắt isActive từ true về false
      updateData.needApprove = true;
      updateData.approved = false;
      updateData.approveDate = null;
    }

    return this.ladiPageRepository.update(id, updateData);
  }
}

