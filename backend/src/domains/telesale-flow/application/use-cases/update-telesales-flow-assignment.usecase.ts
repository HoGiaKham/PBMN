import {
  BadRequestException,
  Injectable,
  NotFoundException
} from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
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
import { TelesalesFlowAssignmentDetailDto } from "../dto/telesales-flow-assignment-response.dto";
import { UpdateTelesalesFlowAssignmentDto } from "../dto/update-telesales-flow-assignment.dto";
import { TelesalesFlowAssignmentHelper } from "../helpers/telesales-flow-assignment.helper";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class UpdateTelesalesFlowAssignmentUseCase {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly cacheService: CacheService,
  ) { }

  async execute(
    id: string,
    dto: UpdateTelesalesFlowAssignmentDto,
    userId: string,
  ): Promise<TelesalesFlowAssignmentDetailDto> {
    return this.dataSource.transaction(async (manager) => {
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowChannelRepo = manager.getRepository(TelesalesFlowAssignmentChannelEntity);
      const flowGroupRepo = manager.getRepository(TelesalesFlowAssignmentGroupEntity);
      const flowProductRepo = manager.getRepository(TelesalesFlowAssignmentProductEntity);
      const productRepo = manager.getRepository(ProductEntity);
      const groupMemberRepo = manager.getRepository(UserGroupMemberEntity);
      const groupRepo = manager.getRepository(UserGroupEntity);
      const channelRepo = manager.getRepository(Channel);

      const existingFlow = await flowRepo.findOne({
        where: { id },
        relations: ["channels", "groups", "products"],
      });

      if (!existingFlow) {
        throw new NotFoundException(
          `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
        );
      }

      const nextChannelIds =
        dto.channelIds ?? existingFlow.channels.map((item) => item.channelId);
      const nextGroupIds =
        dto.groupIds ?? existingFlow.groups.map((item) => item.groupId);
      const nextProductIds =
        dto.productIds ??
        existingFlow.products?.map((item) => item.productId) ??
        [];

      // Validate channels availability
      await this.assertChannelsAvailability(
        nextChannelIds,
        id,
        channelRepo,
        flowChannelRepo,
      );

      // Validate products nếu có
      if (nextProductIds.length > 0) {
        const products = await productRepo.find({
          where: { id: In(nextProductIds) },
        });
        if (products.length !== nextProductIds.length) {
          throw new NotFoundException(
            "Một hoặc nhiều sản phẩm được chọn không tồn tại",
          );
        }
      }

      if (nextGroupIds.length === 0) {
        throw new BadRequestException(
          "Cấu hình cần ít nhất một nhóm để phân phối công việc",
        );
      }

      const groups = await groupRepo.find({
        where: { id: In(nextGroupIds) },
      });

      if (groups.length !== nextGroupIds.length) {
        throw new NotFoundException(
          "Một hoặc nhiều nhóm được chọn không tồn tại",
        );
      }

      // Validate groupTypes trong initialStatusConfig
      const finalInitialStatusConfig =
        dto.initialStatusConfig !== undefined
          ? dto.initialStatusConfig
          : (existingFlow.initialStatusConfig ?? null);
      TelesalesFlowAssignmentHelper.validateGroupTypesInConfig(
        finalInitialStatusConfig,
        groups,
      );

      const availableUserIds = await this.getAvailableUserIds(
        nextGroupIds,
        groupMemberRepo,
      );
      if (availableUserIds.length === 0) {
        throw new BadRequestException(
          "Các nhóm đã chọn không có thành viên nào để phân phối công việc",
        );
      }

      const finalAssignedUserIds =
        TelesalesFlowAssignmentHelper.pickAssignedUsers(
          dto.assignedUserIds ?? existingFlow.assignedUserIds,
          availableUserIds,
        );

      const nextMetadata: Record<string, any> = {
        ...(existingFlow.metadata ?? {}),
        groupIds: nextGroupIds,
        channelIds: nextChannelIds,
        updatedBy: userId,
      };

      await flowRepo.update(id, {
        name: dto.name ?? existingFlow.name,
        description: dto.description ?? existingFlow.description,
        sourceCode: dto.sourceCode ?? existingFlow.sourceCode,
        isActive:
          dto.isActive !== undefined ? dto.isActive : existingFlow.isActive,
        assignedUserIds: finalAssignedUserIds,
        metadata: nextMetadata,
        initialStatusConfig:
          dto.initialStatusConfig !== undefined
            ? dto.initialStatusConfig
            : (existingFlow.initialStatusConfig ?? null),
      });

      if (dto.channelIds) {
        await flowChannelRepo.delete({ flowId: id });
        const newChannels = dto.channelIds.map((channelId) =>
          flowChannelRepo.create({
            flowId: id,
            channelId,
          }),
        );
        await flowChannelRepo.save(newChannels);
      }

      if (dto.groupIds) {
        await flowGroupRepo.delete({ flowId: id });
        const newGroups = dto.groupIds.map((groupId) =>
          flowGroupRepo.create({
            flowId: id,
            groupId,
          }),
        );
        await flowGroupRepo.save(newGroups);
      }

      // Cập nhật products nếu có
      if (dto.productIds !== undefined) {
        await flowProductRepo.delete({ flowId: id });
        if (dto.productIds.length > 0) {
          const newProducts = dto.productIds.map((productId) =>
            flowProductRepo.create({
              flowId: id,
              productId,
            }),
          );
          await flowProductRepo.save(newProducts);
        }
      }

      // Sync TelesalesFlowAssignmentUserEntity
      const flowUserRepo = manager.getRepository(
        TelesalesFlowAssignmentUserEntity,
      );

      // Lấy danh sách user hiện tại trong flow
      const existingUserRecords = await flowUserRepo.find({
        where: { flowId: id },
      });
      const newUserIds = new Set(finalAssignedUserIds);

      // Xóa các user không còn trong assignedUserIds
      const usersToDelete = existingUserRecords.filter(
        (r) => !newUserIds.has(r.userId),
      );
      if (usersToDelete.length > 0) {
        await flowUserRepo.remove(usersToDelete);
      }

      // Map responsibilities từ DTO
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

      // Xử lý userPermissions riêng biệt
      const userPermissions = dto.userPermissions ?? [];

      // Validate userPermissions nếu có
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

      // Thêm các user mới hoặc cập nhật cho user đã có
      const activeUserIds: string[] = [];
      for (const userId of finalAssignedUserIds) {
        const existingRecord = existingUserRecords.find(
          (r) => r.userId === userId,
        );
        const resp = responsibilityMap.get(userId);

        if (existingRecord) {
          // Cập nhật record hiện có
          // existingRecord.isEnabled = true; nếu update enable lại thành true thì sẽ gây conflict với các user đã bị lead group matrix tắt
          if (resp !== undefined) {
            existingRecord.canReceiveTasks =
              resp.canReceiveTasks ?? existingRecord.canReceiveTasks;
            existingRecord.canManageTasks =
              resp.canManageTasks ?? existingRecord.canManageTasks;
          }
          existingRecord.updatedBy = userId;
          await flowUserRepo.save(existingRecord);
          if (
            existingRecord.isEnabled === true &&
            existingRecord.canReceiveTasks === true
          ) {
            activeUserIds.push(userId);
          }
        } else {
          // Tạo record mới
          const newRecord = flowUserRepo.create({
            flowId: id,
            userId,
            isEnabled: true,
            canReceiveTasks: resp?.canReceiveTasks ?? true,
            canManageTasks: resp?.canManageTasks ?? false,
            updatedBy: userId,
          });
          await flowUserRepo.save(newRecord);
          if (
            newRecord.isEnabled === true &&
            newRecord.canReceiveTasks === true
          ) {
            activeUserIds.push(userId);
          }
        }
      }

      // Cập nhật assignedUserIds
      await flowRepo.update(id, {
        assignedUserIds: activeUserIds,
      });

      // Xử lý userPermissions với canManageOrders
      // Nếu có dto.userPermissions, xóa tất cả records cũ và tạo lại
      if (dto.userPermissions !== undefined) {
        const userPermissionRepo = manager.getRepository(
          TelesalesFlowAssignmentUserPermissionEntity,
        );
        // Xóa tất cả records cũ của flow này
        await userPermissionRepo.delete({ flowId: id });
        // Tạo records mới (chỉ tạo nếu có ít nhất 1 permission được bật)
        const permissionsToCreate = userPermissions.filter(p => p.canManageOrders === true);
        if (permissionsToCreate.length > 0) {
          const userPermissionEntities = permissionsToCreate.map((perm) =>
            userPermissionRepo.create({
              flowId: id,
              userId: perm.userId,
              canManageOrders: perm.canManageOrders ?? false,
              createdBy: userId,
              updatedBy: userId,
            }),
          );
          await userPermissionRepo.save(userPermissionEntities);
        }
      }

      // Reload entity với relations
      const flowWithRelations = await flowRepo.findOne({
        where: { id },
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
          `Không tìm thấy cấu hình luồng phân phối vừa cập nhật với id ${id}`,
        );
      }

      // Load products
      const flowProducts = await flowProductRepo.find({
        where: { flowId: id },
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
        where: { flowId: id },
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
        where: { flowId: id, canManageOrders: true },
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
    excludeFlowId: string,
    channelRepo: Repository<Channel>,
    flowChannelRepo: Repository<TelesalesFlowAssignmentChannelEntity>,
  ): Promise<void> {
    if (channelIds.length === 0) return;

    const query = flowChannelRepo
      .createQueryBuilder("flowChannel")
      .leftJoinAndSelect("flowChannel.flow", "flow")
      .leftJoinAndSelect("flowChannel.channel", "channel")
      .where("flowChannel.channelId IN (:...channelIds)", { channelIds })
      .andWhere("flowChannel.flowId <> :flowId", { flowId: excludeFlowId });

    const existing = await query.getMany();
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
