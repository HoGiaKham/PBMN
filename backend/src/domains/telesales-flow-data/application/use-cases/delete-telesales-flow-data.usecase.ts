import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  ITelesalesFlowDataRepository,
  TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
} from "../../domain/repositories/telesales-flow-data.repository.interface";

/**
 * Use case: Xóa TelesalesFlowData
 */
@Injectable()
export class DeleteTelesalesFlowDataUseCase {
  constructor(
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly telesalesFlowDataRepository: ITelesalesFlowDataRepository,
  ) {}

  async execute(id: string, userId: string): Promise<void> {
    const telesalesFlowData = await this.telesalesFlowDataRepository.findById(id);
    if (!telesalesFlowData) {
      throw new NotFoundException(`TelesalesFlowData with id ${id} not found`);
    }
    // Check quyền: chỉ owner mới được xóa
    if (telesalesFlowData.userId !== userId) {
      throw new ForbiddenException(
        "You do not have permission to delete this TelesalesFlowData",
      );
    }
    await this.telesalesFlowDataRepository.delete(id);
  }
}


