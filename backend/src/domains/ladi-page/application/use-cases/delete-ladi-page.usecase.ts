import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";

/**
 * Use case: Xóa LadiPage
 */
@Injectable()
export class DeleteLadiPageUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
  ) {}

  async execute(id: string, userId: string): Promise<void> {
    const ladiPage = await this.ladiPageRepository.findById(id);
    if (!ladiPage) {
      throw new NotFoundException(`LadiPage with id ${id} not found`);
    }
    // Check quyền: chỉ owner mới được xóa
    if (ladiPage.userId !== userId) {
      throw new ForbiddenException(
        "You do not have permission to delete this LadiPage",
      );
    }
    await this.ladiPageRepository.delete(id);
  }
}
