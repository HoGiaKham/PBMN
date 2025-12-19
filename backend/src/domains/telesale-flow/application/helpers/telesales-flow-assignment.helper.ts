import { BadRequestException } from "@nestjs/common";
import { UserGroupType } from "src/shared/enums/user-group.enums";
import {
  TelesalesFlowAssignmentEntity,
  FlowInitialStatusConfig,
} from "../../domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentSummaryDto } from "../dto/telesales-flow-assignment-response.dto";
import { UserGroupEntity } from "../../../user-groups/domain/entities/user-group.entity";

export class TelesalesFlowAssignmentHelper {
  static mapFlowToSummary(
    flow: TelesalesFlowAssignmentEntity,
  ): TelesalesFlowAssignmentSummaryDto {
    const channels = flow.channels ?? [];
    const groups = flow.groups ?? [];
    const products = (flow as any).products ?? [];

    return {
      id: flow.id,
      name: flow.name,
      description: flow.description,
      sourceCode: flow.sourceCode,
      isActive: flow.isActive,
      assignedUserIds: flow.assignedUserIds ?? [],
      channelCount: channels.length,
      groupCount: groups.length,
      userCount: flow.assignedUserIds?.length ?? 0,
      channels: channels.map((item) => ({
        channelId: item.channelId,
        providerName: item.channel?.providerName,
        providerId: item.channel?.providerId,
      })),
      groups: groups.map((item) => ({
        groupId: item.groupId,
        groupName: item.group?.name,
      })),
      products: products.map((item: any) => ({
        productId: item.productId,
        productName: item.product?.name,
        price: item.product?.price,
      })),
      initialStatusConfig: flow.initialStatusConfig ?? null,
      createdAt: flow.createdAt,
      updatedAt: flow.updatedAt,
    };
  }

  static pickAssignedUsers(
    desiredUserIds: string[] | undefined,
    availableUserIds: string[],
  ): string[] {
    const available = new Set(availableUserIds);

    if (!desiredUserIds || desiredUserIds.length === 0) {
      return Array.from(available.values());
    }

    const invalid = desiredUserIds.filter((id) => !available.has(id));
    if (invalid.length > 0) {
      throw new BadRequestException(
        `Các user sau không thuộc nhóm đã chọn: ${invalid.join(", ")}`,
      );
    }

    return Array.from(new Set(desiredUserIds));
  }

  static validateGroupTypesInConfig(
    config: FlowInitialStatusConfig | null | undefined,
    groups: UserGroupEntity[],
  ): void {
    if (!config) return;

    const selectedGroupTypes = new Set(groups.map((g) => g.type));

    const checkConfig = (
      item:
        | { statusId: string; groupTypes?: UserGroupType[] }
        | null
        | undefined,
      label: string,
    ) => {
      if (item?.groupTypes && item.groupTypes.length > 0) {
        const hasMatchingGroup = item.groupTypes.some((type) =>
          selectedGroupTypes.has(type),
        );
        if (!hasMatchingGroup) {
          const typeLabels = item.groupTypes.join(", ");
          throw new BadRequestException(
            `${label}: Đã chọn loại nhóm "${typeLabels}" nhưng không có nhóm nào thuộc loại này trong danh sách nhóm tiếp nhận`,
          );
        }
      }
    };

    checkConfig(config.default, "Mặc định");
    checkConfig(config.newCustomer, "Khách hàng mới");
    checkConfig(config.existingCustomer, "Khách hàng cũ");
  }
}
