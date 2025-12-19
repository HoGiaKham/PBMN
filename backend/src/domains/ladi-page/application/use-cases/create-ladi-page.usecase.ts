import { Inject, Injectable } from "@nestjs/common";
import {
  ILadiPageRepository,
  LADI_PAGE_REPOSITORY_TOKEN,
} from "../../domain/repositories/ladi-page.repository.interface";
import { CreateLadiPageDto } from "../dto/create-ladi-page.dto";
import { LadiPageEntity } from "../../domain/entities/ladi-page.entity";

/**
 * Use case: Tạo LadiPage mới
 */
@Injectable()
export class CreateLadiPageUseCase {
  constructor(
    @Inject(LADI_PAGE_REPOSITORY_TOKEN)
    private readonly ladiPageRepository: ILadiPageRepository,
  ) {}

  async execute(
    dto: CreateLadiPageDto,
    userId: string,
  ): Promise<LadiPageEntity> {
    // Khi tạo mới: isActive = false, approved = false, needApprove = false
    return this.ladiPageRepository.create({
      ...dto,
      userId,
      isActive: false,
      approved: false,
      needApprove: false,
    });
  }
}

