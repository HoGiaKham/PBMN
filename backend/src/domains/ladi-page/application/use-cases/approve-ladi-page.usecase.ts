import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";

/**
 * Use case: Phê duyệt LadiPage (chuyển approved sang true)
 */
@Injectable()
export class ApproveLadiPageUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
  ) {}

  async execute(id: string): Promise<LadiPageEntity> {
    const ladiPage = await this.ladiPageRepository.findById(id);
    if (!ladiPage) {
      throw new NotFoundException(`LadiPage with id ${id} not found`);
    }
    return this.ladiPageRepository.approve(id);
  }
}

