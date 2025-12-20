import { IsEnum, IsOptional } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";
import { ApproveStatus } from "src/shared/enums/telesales.enums";

export class UpdateApproveStatusTelesalesFlowDataDto {
  @IsEnum(ApproveStatus)
  approveStatus: ApproveStatus;

  @IsOptional()
  @IsUUID7()
  flowId?: string; // FlowId cần thiết khi approve (để check conflict)
}

