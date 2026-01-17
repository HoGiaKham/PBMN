import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { DataSource, In, Repository } from "typeorm";
import { Channel } from "../../../channels/domain/entities/channel.entity";
import { ProductEntity } from "../../../products/domain/entities/product.entity";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { UserGroupEntity } from "../../../user-groups/domain/entities/user-group.entity";
import { TelesalesFlowAssignmentChannelEntity } from "../../domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "../../domain/entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentProductEntity } from "../../domain/entities/telesales-flow-assignment-product.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentUserPermissionEntity } from "../../domain/entities/telesales-flow-assignment-user-permission.entity";
import { TelesalesFlowAssignmentEntity } from "../../domain/entities/telesales-flow-assignment.entity";
import { CreateTelesalesFlowAssignmentDto } from "../dto/create-telesales-flow-assignment.dto";
import { TelesalesFlowAssignmentDetailDto } from "../dto/telesales-flow-assignment-response.dto";
import { TelesalesFlowAssignmentHelper } from "../helpers/telesales-flow-assignment.helper";

@Injectable()
export class CreateTelesalesFlowAssignmentUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly cacheService: CacheService,
  ) {}

  async execute(
    userId: string,
    dto: CreateTelesalesFlowAssignmentDto,
  ): Promise<TelesalesFlowAssignmentDetailDto> {
    return this.dataSource.transaction(async (manager) => {
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowChannelRepo = manager.getRepository(
        TelesalesFlowAssignmentChannelEntity,
      );
      const flowGroupRepo = manager.getRepository(
        TelesalesFlowAssignmentGroupEntity,
      );
      const flowProductRepo = manager.getRepository(
        TelesalesFlowAssignmentProductEntity,
      );
      const productRepo = manager.getRepository(ProductEntity);
      const groupMemberRepo = manager.getRepository(UserGroupMemberEntity);
      const groupRepo = manager.getRepository(UserGroupEntity);
      const channelRepo = manager.getRepository(Channel);

      // Validate channels availability
      await this.assertChannelsAvailability(
        dto.channelIds,
        channelRepo,
        flowChannelRepo,
      );

      // Load and validate groups
      const groups = await groupRepo.find({
        where: { id: In(dto.groupIds) },
      });

      if (groups.length !== dto.groupIds.length) {
        throw new NotFoundException(
          "Một hoặc nhiều nhóm được chọn không tồn tại",
        );
      }

      // Validate products nếu có
      if (dto.productIds && dto.productIds.length > 0) {
        const products = await productRepo.find({
          where: { id: In(dto.productIds) },
        });
        if (products.length !== dto.productIds.length) {
          throw new NotFoundException(
            "Một hoặc nhiều sản phẩm được chọn không tồn tại",
          );
        }
      }

      // Validate groupTypes trong initialStatusConfig
      TelesalesFlowAssignmentHelper.validateGroupTypesInConfig(
        dto.initialStatusConfig,
        groups,
      );

      // Get available user IDs
      const availableUserIds = await this.getAvailableUserIds(
        dto.groupIds,
        groupMemberRepo,
      );
      if (availableUserIds.length === 0) {
        throw new BadRequestException(
          "Các nhóm đã chọn không có thành viên nào để phân phối công việc",
        );
      }

      const finalAssignedUserIds =
        TelesalesFlowAssignmentHelper.pickAssignedUsers(
          dto.assignedUserIds,
          availableUserIds,
        );

      // Validate userPermissions nếu có (phải nằm trong danh sách user trong flow)
      const userPermissions = dto.userPermissions ?? [];
      if (userPermissions.length > 0) {
        const validUserIds = new Set(finalAssignedUserIds);
        const invalidUsers = userPermissions.filter(p => !validUserIds.has(p.userId));
        if (invalidUsers.length > 0) {
          const invalidUserIds = invalidUsers.map(u => u.userId);
          throw new BadRequestException(
            `Các user ID sau không thuộc danh sách user trong flow: ${invalidUserIds.join(", ")}`
          );
        }
      }

      // Create flow
      const flow = flowRepo.create({
        name: dto.name,
        description: dto.description,
        sourceCode: dto.sourceCode,
        isActive: dto.isActive ?? true,
        assignedUserIds: finalAssignedUserIds,
        metadata: {
          groupIds: dto.groupIds,
          channelIds: dto.channelIds,
          createdBy: userId,
        },
        initialStatusConfig: dto.initialStatusConfig ?? null,
      });

      const savedFlow = await flowRepo.save(flow);

      // Create channels
      const channelEntities = dto.channelIds.map((channelId) =>
        flowChannelRepo.create({
          flowId: savedFlow.id,
          channelId,
        }),
      );
      await flowChannelRepo.save(channelEntities);

      // Create groups
      const groupEntities = dto.groupIds.map((groupId) =>
        flowGroupRepo.create({
          flowId: savedFlow.id,
          groupId,
        }),
      );
      await flowGroupRepo.save(groupEntities);

      // Create products nếu có
      if (dto.productIds && dto.productIds.length > 0) {
        const productEntities = dto.productIds.map((productId) =>
          flowProductRepo.create({
            flowId: savedFlow.id,
            productId,
          }),
        );
        await flowProductRepo.save(productEntities);
      }

      // Sync TelesalesFlowAssignmentUserEntity
      const flowUserRepo = manager.getRepository(
        TelesalesFlowAssignmentUserEntity,
      );
      const responsibilityMap = new Map<
        string,
        { canReceiveTasks?: boolean; canManageTasks?: boolean }
      >();
      if (dto.userResponsibilities) {
        dto.userResponsibilities.forEach((resp) => {
          responsibilityMap.set(resp.userId, {
            canReceiveTasks: resp.canReceiveTasks,
            canManageTasks: resp.canManageTasks,
          });
        });
      }

      const userEntities = finalAssignedUserIds.map((userId) => {
        const resp = responsibilityMap.get(userId);
        return flowUserRepo.create({
          flowId: savedFlow.id,
          userId,
          isEnabled: true,
          canReceiveTasks: resp?.canReceiveTasks ?? true,
          canManageTasks: resp?.canManageTasks ?? false,
          updatedBy: userId,
        });
      });
      await flowUserRepo.save(userEntities);

      // Tạo records cho userPermissions (chỉ tạo nếu có ít nhất 1 permission được bật)
      const permissionsToCreate = userPermissions.filter(p => p.canManageOrders === true);
      if (permissionsToCreate.length > 0) {
        const userPermissionRepo = manager.getRepository(
          TelesalesFlowAssignmentUserPermissionEntity,
        );
        const userPermissionEntities = permissionsToCreate.map((perm) =>
          userPermissionRepo.create({
            flowId: savedFlow.id,
            userId: perm.userId,
            canManageOrders: perm.canManageOrders ?? false,
            createdBy: userId,
            updatedBy: userId,
          }),
        );
        await userPermissionRepo.save(userPermissionEntities);
      }

      // Update assignedUserIds chỉ chứa user có isEnabled = true VÀ canReceiveTasks = true
      const activeUserIds = userEntities
        .filter((u) => u.isEnabled === true && u.canReceiveTasks === true)
        .map((u) => u.userId);
      await flowRepo.update(savedFlow.id, {
        assignedUserIds: activeUserIds,
      });

      // Reload entity với relations
      const flowWithRelations = await flowRepo.findOne({
        where: { id: savedFlow.id },
        relations: ["channels", "channels.channel", "groups", "groups.group"],
        select: {
          id: true,
          name: true,
          description: true,
          isActive: true,
          assignedUserIds: true,
          initialStatusConfig: true,
          createdAt: true,
          updatedAt: true,
          channels: {
            channelId: true,
            channel: {
              id: true,
              providerName: true,
              providerId: true,
            },
          },
          groups: {
            groupId: true,
            group: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!flowWithRelations) {
        throw new NotFoundException(
          `Không tìm thấy cấu hình luồng phân phối vừa tạo với id ${savedFlow.id}`,
        );
      }

      // Load products
      const flowProducts = await flowProductRepo.find({
        where: { flowId: savedFlow.id },
        relations: {
          product: true,
        },
        select: {
          productId: true,
          product: {
            id: true,
            name: true,
            price: true,
          },
        },
      });

      // Map products vào flow object
      Object.assign(flowWithRelations, {
        products: flowProducts.map((fp) => ({
          productId: fp.productId,
          product: fp.product
            ? {
                id: fp.product.id,
                name: fp.product.name,
                price: fp.product.price,
              }
            : null,
        })),
      });

      // Load user responsibilities với thông tin user
      const flowUsers = await flowUserRepo.find({
        where: { flowId: savedFlow.id },
        select: ["userId", "isEnabled", "canReceiveTasks", "canManageTasks"],
        relations: ["user"],
      });

      const summary =
        TelesalesFlowAssignmentHelper.mapFlowToSummary(flowWithRelations);
      const userResponsibilities = flowUsers.map((u) => ({
        userId: u.userId,
        canReceiveTasks: u.canReceiveTasks,
        canManageTasks: u.canManageTasks,
        isEnabled: u.isEnabled,
      }));

      // Load manageOrdersUsers từ userPermissions table (filter canManageOrders = true)
      const userPermissionRepo = manager.getRepository(
        TelesalesFlowAssignmentUserPermissionEntity,
      );
      const userPermissionsData = await userPermissionRepo.find({
        where: { flowId: savedFlow.id, canManageOrders: true },
        select: ["userId"],
        relations: ["user"],
      });
      const manageOrdersUsers = userPermissionsData.map((u) => ({
        userId: u.userId,
        fullName: (u.user as any)?.fullName ?? null,
        username: (u.user as any)?.username ?? null,
      }));

      await this.cacheService.deleteKeysByTag('telesales-user-settings');

      return {
        ...summary,
        userResponsibilities,
        manageOrdersUsers,
      };
    });
  }

  private async assertChannelsAvailability(
    channelIds: string[],
    channelRepo: Repository<Channel>,
    flowChannelRepo: Repository<TelesalesFlowAssignmentChannelEntity>,
  ): Promise<void> {
    if (channelIds.length === 0) return;

    const existing = await flowChannelRepo
      .createQueryBuilder("flowChannel")
      .leftJoinAndSelect("flowChannel.flow", "flow")
      .leftJoinAndSelect("flowChannel.channel", "channel")
      .where("flowChannel.channelId IN (:...channelIds)", { channelIds })
      .getMany();

    if (existing.length > 0) {
      const conflicts = existing
        .map((item) => {
          const channelName = item.channel?.providerName || item.channelId;
          const flowName = item.flow?.name || item.flowId;
          return `${channelName} (đang thuộc cấu hình "${flowName}")`;
        })
        .join(", ");
      throw new BadRequestException(
        `Các channel sau đã thuộc một cấu hình khác: ${conflicts}`,
      );
    }
  }

  private async getAvailableUserIds(
    groupIds: string[],
    groupMemberRepo: Repository<UserGroupMemberEntity>,
  ): Promise<string[]> {
    if (!groupIds.length) {
      return [];
    }

    const members = await groupMemberRepo
      .createQueryBuilder("member")
      .where("member.groupId IN (:...groupIds)", { groupIds })
      .andWhere("member.isAssignable = :assignable", { assignable: true })
      .andWhere(
        "(member.assignableAfter IS NULL OR member.assignableAfter <= NOW())",
      )
      .andWhere(
        "(member.assignableUntil IS NULL OR member.assignableUntil >= NOW())",
      )
      .getMany();

    const userIds = new Set<string>();
    members.forEach((member) => {
      if (member.userId) {
        userIds.add(member.userId);
      }
    });

    return Array.from(userIds);
  }
}
