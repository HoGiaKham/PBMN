import { Inject, Injectable } from "@nestjs/common";
import { TelesalesTaskActivityEntity } from "../../domain/entities/telesales-task-activity.entity";
import { ITelesalesTaskActivityRepository } from "../../domain/repositories/telesales-task-activity.repository.interface";
import { TelesalesTaskActivityRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class FindTelesalesTaskActivityByIdUseCase {
  constructor(
    @Inject(TelesalesTaskActivityRepositoryToken)
    private readonly activityRepository: ITelesalesTaskActivityRepository,
  ) {}

  async execute(
    activityId: string,
  ): Promise<TelesalesTaskActivityEntity | null> {
    return this.activityRepository.findById(activityId);
  }
}
