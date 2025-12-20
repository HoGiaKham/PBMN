import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  ITelesalesFlowDataRepository,
  TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
} from "../../domain/repositories/telesales-flow-data.repository.interface";
import { TelesalesFlowDataEntity } from "../../domain/entities/telesales-flow-data.entity";

/**
 * Use case: Lấy TelesalesFlowData theo ID
 */
@Injectable()
export class FindTelesalesFlowDataByIdUseCase {
  constructor(
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly telesalesFlowDataRepository: ITelesalesFlowDataRepository,
  ) {}

  async execute(id: string): Promise<TelesalesFlowDataEntity> {
    const telesalesFlowData = await this.telesalesFlowDataRepository.findById(id);
    if (!telesalesFlowData) {
      throw new NotFoundException(`TelesalesFlowData with id ${id} not found`);
    }
    return telesalesFlowData;
  }
}


