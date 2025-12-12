import { UserGroupType } from "src/shared/enums/user-group.enums";
import { TelesalesFlowAssignmentEntity } from "src/domains/telesale-flow/domain/entities/telesales-flow-assignment.entity";

export interface InitialStatusResult {
  statusId: string;
  groupTypes?: UserGroupType[];
}

export interface ResolvedUserPool {
  targetUserIds: string[] | null;
  roundRobinKey: string | null;
  eligibleGroupIds: string[] | null;
  flow: TelesalesFlowAssignmentEntity | null;
  initialStatusResult: InitialStatusResult | null;
}
