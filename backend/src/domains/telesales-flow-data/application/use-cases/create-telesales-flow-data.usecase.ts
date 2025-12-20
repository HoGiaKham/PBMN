import { Inject, Injectable } from "@nestjs/common";
import {
  ITelesalesFlowDataRepository,
  TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
} from "../../domain/repositories/telesales-flow-data.repository.interface";
import { CreateTelesalesFlowDataDto } from "../dto/create-telesales-flow-data.dto";
import { TelesalesFlowDataEntity, TelesalesFlowDataType } from "../../domain/entities/telesales-flow-data.entity";
import { ApproveStatus } from "src/shared/enums/telesales.enums";

/**
 * Use case: Tạo TelesalesFlowData mới
 */
@Injectable()
export class CreateTelesalesFlowDataUseCase {
  constructor(
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly telesalesFlowDataRepository: ITelesalesFlowDataRepository,
  ) {}

  async execute(
    dto: CreateTelesalesFlowDataDto,
    userId: string,
  ): Promise<TelesalesFlowDataEntity> {
    // Khi tạo mới: isActive = false, approveStatus = PENDING
    return this.telesalesFlowDataRepository.create({
      ...dto,
      userId,
      type: dto.type || TelesalesFlowDataType.HOTLINE,
      isActive: false,
      approveStatus: ApproveStatus.PENDING,
    });
  }
}


