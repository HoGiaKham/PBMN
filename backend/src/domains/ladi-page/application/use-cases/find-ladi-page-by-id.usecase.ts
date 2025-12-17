import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";

/**
 * Use case: Lấy LadiPage theo ID
 */
@Injectable()
export class FindLadiPageByIdUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
  ) {}

  async execute(id: string): Promise<LadiPageEntity> {
    const ladiPage = await this.ladiPageRepository.findById(id);
    if (!ladiPage) {
      throw new NotFoundException(`LadiPage with id ${id} not found`);
    }
    return ladiPage;
  }
}

