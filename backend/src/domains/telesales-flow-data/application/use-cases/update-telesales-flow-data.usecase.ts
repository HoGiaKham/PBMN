import {
  Inject,
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import {
  ITelesalesFlowDataRepository,
  TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
} from "../../domain/repositories/telesales-flow-data.repository.interface";
import { UpdateTelesalesFlowDataDto } from "../dto/update-telesales-flow-data.dto";
import { TelesalesFlowDataEntity } from "../../domain/entities/telesales-flow-data.entity";
import { ApproveStatus } from "src/shared/enums/telesales.enums";

/**
 * Use case: Cập nhật TelesalesFlowData
 */
@Injectable()
export class UpdateTelesalesFlowDataUseCase {
  constructor(
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly telesalesFlowDataRepository: ITelesalesFlowDataRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateTelesalesFlowDataDto,
    userId: string,
  ): Promise<TelesalesFlowDataEntity> {
    const telesalesFlowData = await this.telesalesFlowDataRepository.findById(id);
    if (!telesalesFlowData) {
      throw new NotFoundException(`TelesalesFlowData with id ${id} not found`);
    }

    // Check quyền: chỉ owner mới được update
    if (telesalesFlowData.userId !== userId) {
      throw new ForbiddenException(
        "You do not have permission to update this TelesalesFlowData",
      );
    }

    // Logic: Nếu user set isActive về false và đang ở trạng thái APPROVED, 
    // tự động set approveStatus = WAITING_APPROVAL, approveDate = null
    const updateData: Partial<TelesalesFlowDataEntity> = { ...dto };

    if (dto.isActive === false && telesalesFlowData.isActive === true && telesalesFlowData.approveStatus === ApproveStatus.APPROVED) {
      // Nhân viên đang tắt isActive từ true về false khi đã được approve
      // Cần gửi lại để duyệt
      updateData.approveStatus = ApproveStatus.WAITING_APPROVAL;
      updateData.approveDate = null;
      updateData.approvedBy = null;
    }

    return this.telesalesFlowDataRepository.update(id, updateData);
  }
}


