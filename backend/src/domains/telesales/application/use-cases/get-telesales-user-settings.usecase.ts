import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentProductEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment-product.entity";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { UserGroupEntity } from "../../../user-groups/domain/entities/user-group.entity";
import { TelesalesTaskStatusEntity } from "../../domain/entities/telesales-task-status.entity";
import { TelesalesTaskActivityEntity } from "../../domain/entities/telesales-task-activity.entity";
import { TelesalesUserSettingsResponseDto } from "../dto/telesales-user-settings-response.dto";
import { UserGroupRole } from "src/shared/enums/user-group.enums";
import { CacheService } from "src/infrastructure/cache/cache.service";
import {
  ITelesalesFlowDataRepository,
  TELESALES_FLOW_DATA_REPOSITORY_TOKEN,
} from "../../../telesales-flow-data/domain/repositories/telesales-flow-data.repository.interface";
import { ApproveStatus } from "src/shared/enums/telesales.enums";
import {
  ProductAttributeRepositoryToken,
  ProductVariantRepositoryToken,
} from "src/shared/tokens/di.tokens";
import {
  IProductAttributeRepository,
} from "../../../products/domain/repositories/product-attribute.repository.interface";
import {
  IProductVariantRepository,
} from "../../../products/domain/repositories/product-variant.repository.interface";

@Injectable()
export class GetTelesalesUserSettingsUseCase {
  private readonly settingsCacheTag = "telesales-user-settings";

  constructor(
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
    @InjectRepository(TelesalesFlowAssignmentProductEntity)
    private readonly flowProductRepository: Repository<TelesalesFlowAssignmentProductEntity>,
    @InjectRepository(TelesalesTaskStatusEntity)
    private readonly statusRepository: Repository<TelesalesTaskStatusEntity>,
    @InjectRepository(TelesalesTaskActivityEntity)
    private readonly activityEntityRepository: Repository<TelesalesTaskActivityEntity>,
    @Inject(TELESALES_FLOW_DATA_REPOSITORY_TOKEN)
    private readonly flowDataRepository: ITelesalesFlowDataRepository,
    @Inject(ProductAttributeRepositoryToken)
    private readonly productAttributeRepository: IProductAttributeRepository,
    @Inject(ProductVariantRepositoryToken)
    private readonly productVariantRepository: IProductVariantRepository,
    private readonly cacheService: CacheService,
  ) { }

  /**
   * Execute use case: Lấy settings cho user hiện tại
   * Lấy settings cho user hiện tại
   * Bao gồm: groups, flows, users trong groups (nếu user là lead), và activity mapping
   * @param skipProducts - Nếu true, bỏ qua việc lấy products (dùng cho marketing page)
   */
  async execute(
    userId: string,
    skipProducts: boolean = false,
  ): Promise<TelesalesUserSettingsResponseDto> {
    const cacheKey = `telesales:user-settings:${userId}:${skipProducts ? "no-products" : "with-products"}`;

    return this.cacheService.getOrSet(
      cacheKey,
      async () => {
        // 1. Lấy tất cả groups mà user thuộc về
        const userMemberships = await this.groupMemberRepository.find({
          where: { userId },
          relations: ["group"],
        });

        // 8. Lấy tất cả statuses (chỉ active) - lấy trước để có thể return ngay nếu không có memberships
        const allStatusesForEarlyReturn = await this.statusRepository.find({
          where: { isActive: true },
          order: { createdAt: "ASC" },
        });

        const statusesDtoForEarlyReturn = allStatusesForEarlyReturn.map(
          (status) => ({
            id: status.id,
            code: status.code,
            label: status.label,
            description: status.description,
            isActive: status.isActive,
            metadata: status.metadata,
          }),
        );

        if (userMemberships.length === 0) {
          return {
            groups: [],
            flows: [],
            activitiesByStatus: {},
            statuses: statusesDtoForEarlyReturn,
          };
        }

        const userGroupIds = userMemberships.map((m) => m.groupId);

        // 2. Lấy các groups mà user là lead để lấy users trong group đó
        const leadMemberships = userMemberships.filter(
          (m) => m.role === UserGroupRole.LEAD || m.role === UserGroupRole.MANAGER,
        );
        const leadGroupIds = leadMemberships.map((m) => m.groupId);

        // 3. Lấy users trong các lead groups
        const leadGroupMembers =
          leadGroupIds.length > 0
            ? await this.groupMemberRepository.find({
              where: { groupId: In(leadGroupIds) },
              relations: ["user"],
            }) : [];

        // Group users by groupId
        const usersByGroupId = new Map<string, any[]>();
        leadGroupMembers.forEach((member) => {
          if (!usersByGroupId.has(member.groupId)) {
            usersByGroupId.set(member.groupId, []);
          }
          if (member.user) {
            usersByGroupId.get(member.groupId)!.push({
              userId: member.userId,
              fullName: member.user.fullName,
              username: member.user.username,
            });
          }
        });

        // 4. Build groups DTO
        // const groupsDto: TelesalesUserSettingsResponseDto["groups"] =
        //   userGroups.map((group) => ({
        //     groupId: group.id,
        //     groupName: group.name,
        //     groupType: group.type,
        //     users: leadGroupIds.includes(group.id)
        //       ? usersByGroupId.get(group.id) || []
        //       : [],
        //   }));

        // 5. Lấy các flows mà user thuộc về (qua groups)
        const flowGroups = await this.flowGroupRepository.find({
          where: { groupId: In(userGroupIds) },
          relations: ["flow", "group"],
        });

        // Group flows by flowId
        const flowsMap = new Map<
          string,
          {
            flow: TelesalesFlowAssignmentEntity;
            groups: UserGroupEntity[];
          }
        >();

        flowGroups.forEach((fg) => {
          if (!fg.flow || !fg.group) return;

          if (!flowsMap.has(fg.flowId)) {
            flowsMap.set(fg.flowId, {
              flow: fg.flow,
              groups: [],
            });
          }

          const entry = flowsMap.get(fg.flowId)!;
          if (!entry.groups.find((g) => g.id === fg.groupId)) {
            entry.groups.push(fg.group);
          }
        });

        // 6. Lấy products cho tất cả flows (chỉ nếu không skip)
        const flowIds = Array.from(flowsMap.keys());
        const productsByFlowId = new Map<string, any[]>();
        if (!skipProducts && flowIds.length > 0) {
          const flowProducts = await this.flowProductRepository.find({
            where: { flowId: In(flowIds) },
            relations: ["product", "product.category"],
          });

          // Group products by flowId
          flowProducts.forEach((fp) => {
            if (!productsByFlowId.has(fp.flowId)) {
              productsByFlowId.set(fp.flowId, []);
            }
            productsByFlowId.get(fp.flowId)!.push(fp);
          });
        }

        // 6b. Lấy flow_data cho tất cả flows
        const flowDataList =
          flowIds.length > 0
            ? await this.flowDataRepository.findAll({
              flowIds,
              isActive: true,
              approveStatus: ApproveStatus.APPROVED,
              page: 1,
              limit: 1000,
            })
            : { data: [], total: 0, page: 1, limit: 1000 };

        // Group flow_data by flowId
        const flowDataByFlowId = new Map<string, typeof flowDataList.data>();
        flowDataList.data.forEach((fd) => {
          if (!fd.flowId) return;
          if (!flowDataByFlowId.has(fd.flowId)) {
            flowDataByFlowId.set(fd.flowId, []);
          }
          flowDataByFlowId.get(fd.flowId)!.push(fd);
        });

        // 7. Build flows DTO với groups, users, products
        const flowsDto: TelesalesUserSettingsResponseDto["flows"] = await Promise.all(
          Array.from(flowsMap.values()).map(async ({ flow, groups }) => {
            const groupsWithUsers = groups.map((group) => {
              const isLeadGroup = leadGroupIds.includes(group.id);
              return {
                groupId: group.id,
                groupName: group.name,
                groupType: group.type,
                users: isLeadGroup ? usersByGroupId.get(group.id) || [] : [],
              };
            });

            // Map products cho flow này (chỉ nếu không skip)
            const flowProductsList = skipProducts ? [] : productsByFlowId.get(flow.id) || [];
            const productsDto = await Promise.all(
              flowProductsList.map(async (fp) => {
                // Load attributes và variants cho product
                const [attributes, variants] = await Promise.all([
                  this.productAttributeRepository.findByProductId(fp.productId),
                  this.productVariantRepository.findByProductId(fp.productId),
                ]);

                return {
                  productId: fp.productId,
                  productName: fp.product?.name || null,
                  price: fp.product?.price || null,
                  unit: fp.product?.unit || null,
                  categoryName: fp.product?.category?.name || null,
                  attributes: attributes.map((attr) => ({
                    id: attr.id,
                    code: attr.code,
                    name: attr.name,
                    sortOrder: attr.sortOrder,
                    values: (attr.values || []).map((val) => ({
                      id: val.id,
                      value: val.value,
                      sortOrder: val.sortOrder,
                    })),
                  })),
                  variants: variants.map((variant) => ({
                    id: variant.id,
                    name: variant.name,
                    price: variant.price,
                    stock: variant.stock,
                    isActive: variant.isActive,
                    sku: variant.sku,
                    attributeValueIds: variant.attributeValueIds,
                    options: variant.options?.map((opt) => ({
                      attributeId: opt.attributeId,
                      attributeValueId: opt.attributeValueId,
                    })),
                  })),
                };
              }),
            );

          // Map flow_data cho flow này
          const flowDataList = flowDataByFlowId.get(flow.id) || [];
          const flowDataDto = flowDataList.map((fd) => ({
            id: fd.id,
            name: fd.name || null,
            type: fd.type,
            isActive: fd.isActive,
            approveStatus: fd.approveStatus,
            metadata: fd.metadata || null,
          }));

            return {
              flowId: flow.id,
              flowName: flow.name,
              groups: groupsWithUsers,
              products: productsDto,
              flowData: flowDataDto,
            };
          }),
        );

        // 9. Lấy tất cả activities và map theo fromStatusId (chỉ lấy active và có đầy đủ toStatus, action)
        const allActivities = await this.activityEntityRepository.find({
          where: { isActive: true },
          relations: ["toStatus", "action"],
        });

        const activitiesByStatus: Record<
          string,
          TelesalesUserSettingsResponseDto["activitiesByStatus"][string]
        > = {};

        allActivities.forEach((activity) => {
          // Chỉ lấy activities có đầy đủ toStatus và action
          if (!activity.toStatus || !activity.action) {
            return;
          }

          const statusKey = activity.fromStatusId ?? "null";
          if (!activitiesByStatus[statusKey]) {
            activitiesByStatus[statusKey] = [];
          }

          activitiesByStatus[statusKey].push({
            id: activity.id,
            actionId: activity.actionId,
            toStatusId: activity.toStatusId,
            action: {
              id: activity.action.id,
              label: activity.action.label,
            },
            toStatus: {
              id: activity.toStatus.id,
              label: activity.toStatus.label,
            },
            metadata: activity.metadata,
          });
        });

        // 8. Lấy tất cả statuses (chỉ active)
        const allStatuses = await this.statusRepository.find({
          where: { isActive: true },
          order: { createdAt: "ASC" },
        });

        const statusesDto = allStatuses.map((status) => ({
          id: status.id,
          code: status.code,
          label: status.label,
          description: status.description,
          isActive: status.isActive,
          metadata: status.metadata,
        }));

        return {
          flows: flowsDto,
          activitiesByStatus,
          statuses: statusesDto,
        };
      },
      {
        ttlSeconds: 5 * 60, // 5 phút
        tags: [this.settingsCacheTag],
      },
    );
  }
}
