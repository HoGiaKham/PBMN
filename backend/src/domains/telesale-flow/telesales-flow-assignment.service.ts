import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { UserGroupRole, UserGroupType } from "src/shared/enums/user-group.enums";
import { DataSource, In, Repository } from "typeorm";
import { Channel } from "../channels/entities/channel.entity";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity";
import { User } from "../users/entities/user.entity";
import { CreateTelesalesFlowAssignmentDto } from "./dto/create-telesales-flow-assignment.dto";
import { FlowUserMatrixGroupDto } from "./dto/lead-flow-user-matrix.dto";
import { ResolveTelesalesFlowUsersDto } from "./dto/resolve-telesales-flow-users.dto";
import {
  AssignmentFlowChannelOption,
  AssignmentFlowUserDto,
  TelesalesFlowAssignmentDetailDto,
  TelesalesFlowAssignmentSummaryDto,
} from "./dto/telesales-flow-assignment-response.dto";
import { UpdateTelesalesFlowAssignmentDto } from "./dto/update-telesales-flow-assignment.dto";
import { TelesalesFlowAssignmentChannelEntity } from "./entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentGroupEntity } from "./entities/telesales-flow-assignment-group.entity";
import { TelesalesFlowAssignmentUserEntity } from "./entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentProductEntity } from "./entities/telesales-flow-assignment-product.entity";
import { FlowInitialStatusConfig, TelesalesFlowAssignmentEntity } from "./entities/telesales-flow-assignment.entity";
import { ProductEntity } from "../products/entities/product.entity";

@Injectable()
export class TelesalesFlowAssignmentService {
  constructor(
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
    @InjectRepository(TelesalesFlowAssignmentGroupEntity)
    private readonly flowGroupRepository: Repository<TelesalesFlowAssignmentGroupEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    @InjectRepository(TelesalesFlowAssignmentProductEntity)
    private readonly flowProductRepository: Repository<TelesalesFlowAssignmentProductEntity>,
    @InjectRepository(Channel)
    private readonly channelRepository: Repository<Channel>,
    @InjectRepository(UserGroupEntity)
    private readonly groupRepository: Repository<UserGroupEntity>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepository: Repository<UserGroupMemberEntity>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(ProductEntity)
    private readonly productRepository: Repository<ProductEntity>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) { }

  async findAll(): Promise<TelesalesFlowAssignmentSummaryDto[]> {
    // Load flows với channels và groups (không load products để tránh memory issue)
    const flows = await this.flowRepository.find({
      order: { updatedAt: "DESC" },
      relations: [
        "channels",
        "channels.channel",
        "groups",
        "groups.group",
      ],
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
          id: true,
          flowId: true,
          channelId: true,
          channel: {
            id: true,
            providerName: true,
            providerId: true,
          },
        },
        groups: {
          id: true,
          flowId: true,
          groupId: true,
          group: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Load assignedUserIds từ TelesalesFlowAssignmentUserEntity (chỉ lấy enabled và canReceiveTasks)
    const flowIds = flows.map((flow) => flow.id);
    const enabledUsers = await this.flowUserRepository.find({
      where: { flowId: In(flowIds), isEnabled: true, canReceiveTasks: true },
      select: ["flowId", "userId"],
    });

    const enabledUsersByFlowId = new Map<string, string[]>();
    enabledUsers.forEach((user) => {
      if (!enabledUsersByFlowId.has(user.flowId)) {
        enabledUsersByFlowId.set(user.flowId, []);
      }
      enabledUsersByFlowId.get(user.flowId)!.push(user.userId);
    });

    // Load products cho tất cả flows trong một query để tránh N+1
    const flowProducts = flowIds.length > 0
      ? await this.flowProductRepository.find({
        where: { flowId: In(flowIds) },
        relations: {
          product: true,
        },
        select: {
          flowId: true,
          productId: true,
          product: {
            id: true,
            name: true,
            price: true,
          },
        },
      })
      : [];

    // Group products by flowId
    const productsByFlowId = new Map<string, typeof flowProducts>();
    flowProducts.forEach((fp) => {
      if (!productsByFlowId.has(fp.flowId)) {
        productsByFlowId.set(fp.flowId, []);
      }
      productsByFlowId.get(fp.flowId)!.push(fp);
    });

    return flows.map((flow) => {
      // Override assignedUserIds với dữ liệu từ TelesalesFlowAssignmentUserEntity
      flow.assignedUserIds = enabledUsersByFlowId.get(flow.id) ?? [];

      // Map products vào flow object để tương thích với mapFlowToSummary
      const flowProductsList = productsByFlowId.get(flow.id) ?? [];
      Object.assign(flow, {
        products: flowProductsList.map((fp) => ({
          productId: fp.productId,
          product: fp.product ? {
            id: fp.product.id,
            name: fp.product.name,
            price: fp.product.price,
          } : null,
        })),
      });

      return this.mapFlowToSummary(flow);
    });
  }

  async findOne(id: string): Promise<TelesalesFlowAssignmentDetailDto> {
    // Load flow với channels và groups (không load products để tránh memory issue)
    const flow = await this.flowRepository.findOne({
      where: { id },
      relations: [
        "channels",
        "channels.channel",
        "groups",
        "groups.group",
      ],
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
          id: true,
          flowId: true,
          channelId: true,
          channel: {
            id: true,
            providerName: true,
            providerId: true,
          },
        },
        groups: {
          id: true,
          flowId: true,
          groupId: true,
          group: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!flow) {
      throw new NotFoundException(
        `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
      );
    }

    // Load products riêng với select cụ thể để tránh load toàn bộ Product entity
    const flowProducts = await this.flowProductRepository.find({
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

    // Map products vào flow object để tương thích với mapFlowToSummary
    // Sử dụng Object.assign để giữ type safety
    Object.assign(flow, {
      products: flowProducts.map((fp) => ({
        productId: fp.productId,
        product: fp.product ? {
          id: fp.product.id,
          name: fp.product.name,
          price: fp.product.price,
        } : null,
      })),
    });

    // Load tất cả users trong flow để trả về userResponsibilities
    const flowUsers = await this.flowUserRepository.find({
      where: { flowId: id },
      select: ["userId", "isEnabled", "canReceiveTasks", "canManageTasks"],
    });

    // assignedUserIds chỉ chứa users có isEnabled = true VÀ canReceiveTasks = true (để truy vấn nhanh)
    const activeUsers = flowUsers.filter(
      (u) => u.isEnabled === true && u.canReceiveTasks === true,
    );
    flow.assignedUserIds = activeUsers.map((u) => u.userId);

    const summary = this.mapFlowToSummary(flow);

    // Thêm userResponsibilities vào detail response
    const userResponsibilities = flowUsers.map((u) => ({
      userId: u.userId,
      canReceiveTasks: u.canReceiveTasks,
      canManageTasks: u.canManageTasks,
      isEnabled: u.isEnabled,
    }));

    return {
      ...summary,
      userResponsibilities,
    };
  }

  async create(
    userId: string,
    dto: CreateTelesalesFlowAssignmentDto,
  ): Promise<TelesalesFlowAssignmentDetailDto> {
    return this.dataSource.transaction(async (manager) => {
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowChannelRepo =
        manager.getRepository(TelesalesFlowAssignmentChannelEntity);
      const flowGroupRepo =
        manager.getRepository(TelesalesFlowAssignmentGroupEntity);
      const flowProductRepo =
        manager.getRepository(TelesalesFlowAssignmentProductEntity);
      const productRepo = manager.getRepository(ProductEntity);

      await this.assertChannelsAvailability(dto.channelIds);
      const groups = await this.loadGroups(dto.groupIds);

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

      if (groups.length !== dto.groupIds.length) {
        throw new NotFoundException(
          "Một hoặc nhiều nhóm được chọn không tồn tại",
        );
      }

      // Validate groupTypes trong initialStatusConfig
      this.validateGroupTypesInConfig(dto.initialStatusConfig, groups);

      const availableUserIds = await this.getAvailableUserIds(dto.groupIds);
      if (availableUserIds.length === 0) {
        throw new BadRequestException(
          "Các nhóm đã chọn không có thành viên nào để phân phối công việc",
        );
      }

      const finalAssignedUserIds = this.pickAssignedUsers(
        dto.assignedUserIds,
        availableUserIds,
      );

      const flow = flowRepo.create({
        name: dto.name,
        description: dto.description,
        accountId: dto.accountId,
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

      const channelEntities = dto.channelIds.map((channelId) =>
        flowChannelRepo.create({
          flowId: savedFlow.id,
          channelId,
        }),
      );
      await flowChannelRepo.save(channelEntities);

      const groupEntities = dto.groupIds.map((groupId) =>
        flowGroupRepo.create({
          flowId: savedFlow.id,
          groupId,
        }),
      );
      await flowGroupRepo.save(groupEntities);

      // Lưu products nếu có
      if (dto.productIds && dto.productIds.length > 0) {
        const productEntities = dto.productIds.map((productId) =>
          flowProductRepo.create({
            flowId: savedFlow.id,
            productId,
          }),
        );
        await flowProductRepo.save(productEntities);
      }

      // Sync TelesalesFlowAssignmentUserEntity với assignedUserIds và responsibilities
      const flowUserRepo = manager.getRepository(TelesalesFlowAssignmentUserEntity);
      const responsibilityMap = new Map<string, { canReceiveTasks?: boolean; canManageTasks?: boolean }>();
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

      // Cập nhật assignedUserIds chỉ chứa user có isEnabled = true VÀ canReceiveTasks = true
      const activeUserIds = userEntities
        .filter((u) => u.isEnabled === true && u.canReceiveTasks === true)
        .map((u) => u.userId);
      await flowRepo.update(savedFlow.id, {
        assignedUserIds: activeUserIds,
      });

      // Reload entity với relations trong transaction thay vì gọi findOne (sử dụng repository chính)
      const flowWithRelations = await flowRepo.findOne({
        where: { id: savedFlow.id },
        relations: [
          "channels",
          "channels.channel",
          "groups",
          "groups.group",
        ],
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

      // Load products riêng với select cụ thể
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
          product: fp.product ? {
            id: fp.product.id,
            name: fp.product.name,
            price: fp.product.price,
          } : null,
        })),
      });

      // assignedUserIds đã được sync với TelesalesFlowAssignmentUserEntity
      return this.mapFlowToSummary(flowWithRelations);
    });
  }

  async update(
    id: string,
    dto: UpdateTelesalesFlowAssignmentDto,
    userId: string,
  ): Promise<TelesalesFlowAssignmentDetailDto> {
    return this.dataSource.transaction(async (manager) => {
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowChannelRepo =
        manager.getRepository(TelesalesFlowAssignmentChannelEntity);
      const flowGroupRepo =
        manager.getRepository(TelesalesFlowAssignmentGroupEntity);
      const flowProductRepo =
        manager.getRepository(TelesalesFlowAssignmentProductEntity);
      const productRepo = manager.getRepository(ProductEntity);

      const existingFlow = await flowRepo.findOne({
        where: { id },
        relations: ["channels", "groups", "products"],
      });

      if (!existingFlow) {
        throw new NotFoundException(
          `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
        );
      }

      const nextChannelIds = dto.channelIds ?? existingFlow.channels.map(
        (item) => item.channelId,
      );
      const nextGroupIds = dto.groupIds ?? existingFlow.groups.map(
        (item) => item.groupId,
      );
      const nextProductIds = dto.productIds ?? existingFlow.products?.map(
        (item) => item.productId,
      ) ?? [];

      await this.assertChannelsAvailability(nextChannelIds, id);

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

      const groups = await this.loadGroups(nextGroupIds);
      if (groups.length !== nextGroupIds.length) {
        throw new NotFoundException(
          "Một hoặc nhiều nhóm được chọn không tồn tại",
        );
      }

      // Validate groupTypes trong initialStatusConfig
      const finalInitialStatusConfig =
        dto.initialStatusConfig !== undefined
          ? dto.initialStatusConfig
          : existingFlow.initialStatusConfig ?? null;
      this.validateGroupTypesInConfig(finalInitialStatusConfig, groups);

      const availableUserIds = await this.getAvailableUserIds(nextGroupIds);
      if (availableUserIds.length === 0) {
        throw new BadRequestException(
          "Các nhóm đã chọn không có thành viên nào để phân phối công việc",
        );
      }

      const finalAssignedUserIds = this.pickAssignedUsers(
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
        accountId: dto.accountId ?? existingFlow.accountId,
        isActive:
          dto.isActive !== undefined ? dto.isActive : existingFlow.isActive,
        assignedUserIds: finalAssignedUserIds,
        metadata: nextMetadata,
        initialStatusConfig:
          dto.initialStatusConfig !== undefined
            ? dto.initialStatusConfig
            : existingFlow.initialStatusConfig ?? null,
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

      // Sync TelesalesFlowAssignmentUserEntity với assignedUserIds mới và responsibilities
      const flowUserRepo = manager.getRepository(TelesalesFlowAssignmentUserEntity);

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
      const responsibilityMap = new Map<string, { canReceiveTasks?: boolean; canManageTasks?: boolean }>();
      if (dto.userResponsibilities) {
        dto.userResponsibilities.forEach((resp) => {
          responsibilityMap.set(resp.userId, {
            canReceiveTasks: resp.canReceiveTasks,
            canManageTasks: resp.canManageTasks,
          });
        });
      }

      // Thêm các user mới hoặc cập nhật cho user đã có
      const activeUserIds: string[] = [];
      for (const userId of finalAssignedUserIds) {
        const existingRecord = existingUserRecords.find((r) => r.userId === userId);
        const resp = responsibilityMap.get(userId);

        if (existingRecord) {
          // Cập nhật record hiện có
          existingRecord.isEnabled = true;
          if (resp !== undefined) {
            existingRecord.canReceiveTasks = resp.canReceiveTasks ?? existingRecord.canReceiveTasks;
            existingRecord.canManageTasks = resp.canManageTasks ?? existingRecord.canManageTasks;
          }
          existingRecord.updatedBy = userId;
          await flowUserRepo.save(existingRecord);
          // Chỉ thêm vào assignedUserIds nếu isEnabled = true VÀ canReceiveTasks = true
          if (existingRecord.isEnabled === true && existingRecord.canReceiveTasks === true) {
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
          // Chỉ thêm vào assignedUserIds nếu isEnabled = true VÀ canReceiveTasks = true
          if (newRecord.isEnabled === true && newRecord.canReceiveTasks === true) {
            activeUserIds.push(userId);
          }
        }
      }

      // Cập nhật assignedUserIds chỉ chứa user có isEnabled = true VÀ canReceiveTasks = true
      await flowRepo.update(id, {
        assignedUserIds: activeUserIds,
      });

      // Reload entity với relations trong transaction thay vì gọi findOne (sử dụng repository chính)
      const flowWithRelations = await flowRepo.findOne({
        where: { id },
        relations: [
          "channels",
          "channels.channel",
          "groups",
          "groups.group",
        ],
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

      // Load products riêng với select cụ thể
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
          product: fp.product ? {
            id: fp.product.id,
            name: fp.product.name,
            price: fp.product.price,
          } : null,
        })),
      });

      // assignedUserIds đã được sync với TelesalesFlowAssignmentUserEntity
      return this.mapFlowToSummary(flowWithRelations);
    });
  }

  async remove(id: string): Promise<void> {
    const flow = await this.flowRepository.findOne({ where: { id } });
    if (!flow) {
      throw new NotFoundException(
        `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
      );
    }
    await this.flowRepository.delete(id);
  }

  async resolveUsers(
    dto: ResolveTelesalesFlowUsersDto,
  ): Promise<AssignmentFlowUserDto[]> {
    const snapshot = await this.buildUserSnapshot(dto.groupIds);
    return snapshot.map((item) => ({
      ...item,
    }));
  }

  async findFlowByChannelId(
    channelId: string,
  ): Promise<TelesalesFlowAssignmentEntity | null> {
    const flowChannel = await this.flowChannelRepository
      .createQueryBuilder("fc")
      .leftJoinAndSelect("fc.flow", "flow")
      .leftJoinAndSelect("flow.channels", "channels")
      .leftJoinAndSelect("channels.channel", "channel")
      .leftJoinAndSelect("flow.groups", "groups")
      .leftJoinAndSelect("groups.group", "group")
      .where("fc.channelId = :channelId", { channelId })
      .andWhere("flow.isActive = :isActive", { isActive: true })
      .select([
        "fc.id",
        "fc.channelId",
        "flow.id",
        "flow.name",
        "flow.description",
        "flow.isActive",
        "flow.assignedUserIds",
        "flow.initialStatusConfig",
        "flow.createdAt",
        "flow.updatedAt",
        "channels.channelId",
        "channel.id",
        "channel.providerName",
        "channel.providerId",
        "groups.groupId",
        "group.id",
        "group.name",
        "group.type",
      ])
      .getOne();

    if (!flowChannel?.flow) {
      return null;
    }

    // Load assignedUserIds từ TelesalesFlowAssignmentUserEntity (chỉ lấy enabled và canReceiveTasks)
    const enabledUsers = await this.flowUserRepository.find({
      where: { flowId: flowChannel.flow.id, isEnabled: true, canReceiveTasks: true },
      select: ["userId"],
    });

    flowChannel.flow.assignedUserIds = enabledUsers.map((u) => u.userId);

    return flowChannel.flow;
  }

  async getAssignableChannels(): Promise<AssignmentFlowChannelOption[]> {
    // Load tất cả channels
    const channels = await this.channelRepository.find({
      order: { providerName: "ASC" },
    });

    // Load tất cả flowChannel mappings với flow relations
    const flowChannels = await this.flowChannelRepository.find({
      relations: ["flow"],
      select: {
        channelId: true,
        flowId: true,
        flow: {
          id: true,
          name: true,
        },
      },
    });

    // Tạo map từ channelId -> flow
    const flowMap = new Map<string, { id: string; name: string }>();
    flowChannels.forEach((fc) => {
      if (fc.flow) {
        flowMap.set(fc.channelId, {
          id: fc.flow.id,
          name: fc.flow.name,
        });
      }
    });

    return channels.map((channel) => {
      const flow = flowMap.get(channel.id);

      return {
        channelId: channel.id,
        providerName: channel.providerName,
        providerId: channel.providerId,
        assignedFlowId: flow?.id,
        assignedFlowName: flow?.name,
      };
    });
  }

  async getChannelsByFlowId(flowId: string): Promise<Array<{ channelId: string; providerId: string; providerName: string }>> {
    // Query trực tiếp theo flowId từ TelesalesFlowAssignmentChannelEntity với join Channel
    // Dùng innerJoin và addSelect thay vì innerJoinAndSelect với select để đảm bảo load được relation
    const flowChannels = await this.flowChannelRepository
      .createQueryBuilder("fc")
      .innerJoin("fc.channel", "channel")
      .addSelect([
        "channel.id",
        "channel.providerId",
        "channel.providerName",
      ])
      .where("fc.flowId = :flowId", { flowId })
      .getMany(); 

    return flowChannels
      .filter((fc) => fc.channel !== null && fc.channel !== undefined)
      .map((fc) => ({
        channelId: fc.channel.id,
        providerId: fc.channel.providerId,
        providerName: fc.channel.providerName,
      }));
  }

  async getLeadAssignmentMatrix(
    userId: string,
  ): Promise<FlowUserMatrixGroupDto[]> {
    const leadMemberships = await this.groupMemberRepository.find({
      where: { userId, role: In([UserGroupRole.LEAD, UserGroupRole.MANAGER]) },
      relations: ["group"],
    });

    if (!leadMemberships.length) {
      return [];
    }

    const leadGroupIds = leadMemberships.map((membership) => membership.groupId);
    const groupInfoMap = new Map<string, UserGroupEntity>();
    leadMemberships.forEach((membership) => {
      if (membership.group) {
        groupInfoMap.set(membership.groupId, membership.group);
      }
    });

    const groupMembers = await this.groupMemberRepository.find({
      where: { groupId: In(leadGroupIds) },
      relations: ["user"],
    });

    const membersByGroup = new Map<string, UserGroupMemberEntity[]>();
    groupMembers.forEach((member) => {
      if (!membersByGroup.has(member.groupId)) {
        membersByGroup.set(member.groupId, []);
      }
      membersByGroup.get(member.groupId)!.push(member);
    });

    const flowGroupLinks = await this.flowGroupRepository.find({
      where: { groupId: In(leadGroupIds) },
    });

    const flowIds = Array.from(new Set(flowGroupLinks.map((link) => link.flowId)));
    const flows = flowIds.length
      ? await this.flowRepository.find({
        where: { id: In(flowIds) },
        relations: ["channels"],
      })
      : [];

    // Load assignedUserIds và user overrides từ TelesalesFlowAssignmentUserEntity
    const flowUserRecords = flowIds.length
      ? await this.flowUserRepository.find({
        where: { flowId: In(flowIds) },
        select: ["flowId", "userId", "isEnabled", "updatedAt"],
      })
      : [];

    const enabledUsersByFlowId = new Map<string, string[]>();
    const userOverridesByFlowId = new Map<string, Map<string, { isEnabled: boolean; updatedAt?: Date }>>();

    flowUserRecords.forEach((record) => {
      // Map enabled users
      if (record.isEnabled) {
        if (!enabledUsersByFlowId.has(record.flowId)) {
          enabledUsersByFlowId.set(record.flowId, []);
        }
        enabledUsersByFlowId.get(record.flowId)!.push(record.userId);
      }

      // Map all user overrides (enabled/disabled) với updatedAt
      if (!userOverridesByFlowId.has(record.flowId)) {
        userOverridesByFlowId.set(record.flowId, new Map());
      }
      userOverridesByFlowId.get(record.flowId)!.set(record.userId, {
        isEnabled: record.isEnabled,
        updatedAt: record.updatedAt,
      });
    });

    const flowMap = new Map<string, TelesalesFlowAssignmentEntity>();
    flows.forEach((flow) => {
      // Override assignedUserIds với dữ liệu từ TelesalesFlowAssignmentUserEntity
      flow.assignedUserIds = enabledUsersByFlowId.get(flow.id) ?? [];
      flowMap.set(flow.id, flow);
    });

    return leadGroupIds.map((groupId) => {
      const groupMembersList = membersByGroup.get(groupId) ?? [];
      const linksForGroup = flowGroupLinks.filter(
        (link) => link.groupId === groupId,
      );

      const flowsForGroup = linksForGroup
        .map((link) => flowMap.get(link.flowId))
        .filter(
          (flow): flow is TelesalesFlowAssignmentEntity => Boolean(flow),
        );

      const groupMemberIds = new Set(groupMembersList.map((member) => member.userId));
      const totalUserCount = groupMembersList.length;

      const flowDtos = flowsForGroup.map((flow) => {
        // Tính số user đã được chọn tham gia flow (có trong assignedUserIds)
        const assignedUserIds = flow.assignedUserIds ?? [];
        const groupAssignedUserIds = assignedUserIds.filter((userId) =>
          groupMemberIds.has(userId),
        );

        // Tính số user đang enabled từ TelesalesFlowAssignmentUserEntity
        const overrideMap = userOverridesByFlowId.get(flow.id);
        const activeUserIds = groupAssignedUserIds.filter((userId) => {
          const override = overrideMap?.get(userId);
          // Nếu có record trong TelesalesFlowAssignmentUserEntity, dùng giá trị isEnabled
          // Nếu không có record, user không được assign nên không tính
          return override?.isEnabled === true;
        });

        return {
          flowId: flow.id,
          flowName: flow.name,
          channelCount: flow.channels?.length ?? 0,
          activeUserCount: activeUserIds.length,
          totalUserCount,
        };
      });

      const userRows = groupMembersList.map((member) => {
        const cells = flowDtos.map((flowDto) => {
          const flow = flowMap.get(flowDto.flowId);
          const overrideMap = userOverridesByFlowId.get(flowDto.flowId);
          const override = overrideMap?.get(member.userId);

          // Kiểm tra user có trong assignedUserIds của flow không (đã được check trong editor)
          const isAssigned = flow?.assignedUserIds?.includes(member.userId) ?? false;

          // included = user đã được chọn tham gia flow (có trong assignedUserIds)
          const included = isAssigned;

          // enabled: lấy từ TelesalesFlowAssignmentUserEntity, nếu không có record thì false
          const enabled = override?.isEnabled === true;

          return {
            flowId: flowDto.flowId,
            included,
            enabled,
            updatedAt: override?.updatedAt,
          };
        });

        return {
          userId: member.userId,
          fullName: member.user?.fullName,
          username: member.user?.username,
          cells,
        };
      });

      return {
        groupId,
        groupName: groupInfoMap.get(groupId)?.name ?? "Không xác định",
        flows: flowDtos,
        users: userRows,
      };
    });
  }

  /**
   * Cập nhật trạng thái isEnabled của user trong flow
   * 
   * Nghiệp vụ:
   * - Chỉ Lead/Manager của group có thể cập nhật users trong group của họ
   * - Method này chỉ cập nhật isEnabled (ví dụ: member nghỉ phép thì set isEnabled = false)
   * - Không thay đổi canReceiveTasks hay canManageTasks (được quản lý ở flow editor)
   * - Sau khi cập nhật, sync lại assignedUserIds trong flow entity
   *   (chỉ lưu users có isEnabled = true VÀ canReceiveTasks = true để truy vấn nhanh)
   * 
   * @param flowId - ID của flow
   * @param targetUserId - ID của user cần cập nhật
   * @param actorId - ID của Lead/Manager thực hiện action
   * @param enabled - Trạng thái mới (true: tham gia flow, false: tạm thời không tham gia)
   */
  async updateFlowUserAssignment(
    flowId: string,
    targetUserId: string,
    actorId: string,
    enabled: boolean,
  ): Promise<{ flowId: string; userId: string; enabled: boolean }> {
    return this.dataSource.transaction(async (manager) => {
      const flowRepo = manager.getRepository(TelesalesFlowAssignmentEntity);
      const flowUserRepo = manager.getRepository(TelesalesFlowAssignmentUserEntity);
      const groupMemberRepo = manager.getRepository(UserGroupMemberEntity);

      const flow = await flowRepo.findOne({
        where: { id: flowId },
        relations: ["groups"],
      });

      if (!flow) {
        throw new NotFoundException(
          `Không tìm thấy cấu hình luồng phân phối với id ${flowId}`,
        );
      }
      const flowGroupIds = flow.groups?.map((group) => group.groupId) ?? [];
      if (!flowGroupIds.length) {
        throw new BadRequestException(
          "Cấu hình này chưa gắn nhóm nào để quản lý người dùng",
        );
      }

      // Kiểm tra actor có phải Lead của group trong flow không
      const leadGroups = await groupMemberRepo.find({
        where: {
          userId: actorId,
          role: In([UserGroupRole.LEAD, UserGroupRole.MANAGER]),
          groupId: In(flowGroupIds),
        },
      });

      if (!leadGroups.length) {
        throw new ForbiddenException(
          "Bạn không có quyền cập nhật cấu hình người dùng cho workflow này",
        );
      }

      // Kiểm tra target user có thuộc group mà actor quản lý không
      const leadGroupIds = leadGroups.map((group) => group.groupId);
      const targetMembership = await groupMemberRepo.findOne({
        where: { userId: targetUserId, groupId: In(leadGroupIds) },
      });

      if (!targetMembership) {
        throw new ForbiddenException(
          "Người dùng không thuộc nhóm bạn quản lý trong workflow này",
        );
      }

      // Tìm hoặc tạo record
      let record = await flowUserRepo.findOne({
        where: { flowId, userId: targetUserId },
      });

      if (!record) {
        record = flowUserRepo.create({
          flowId,
          userId: targetUserId,
          // Mặc định: isEnabled theo param, canReceiveTasks theo param hoặc true, canManageTasks = false
          isEnabled: enabled,
          canReceiveTasks: enabled,
          canManageTasks: false,
        });
      } else {
        // Cập nhật isEnabled và canReceiveTasks (nếu có), KHÔNG BAO GIỜ update canManageTasks
        record.isEnabled = enabled;
      }

      record.updatedBy = actorId;
      await flowUserRepo.save(record);

      // Sync lại assignedUserIds trong flow entity
      // Lấy tất cả users trong flow và chỉ thêm vào activeUserIds nếu isEnabled = true VÀ canReceiveTasks = true
      const allUsers = await flowUserRepo.find({
        where: { flowId },
        select: ["userId", "isEnabled", "canReceiveTasks"],
      });

      const activeUserIds = allUsers
        .filter((u) => u.isEnabled === true && u.canReceiveTasks === true)
        .map((u) => u.userId);

      await flowRepo.update(flowId, {
        assignedUserIds: activeUserIds,
      });

      return { flowId, userId: targetUserId, enabled };
    });
  }

  private mapFlowToSummary(
    flow: TelesalesFlowAssignmentEntity,
  ): TelesalesFlowAssignmentSummaryDto {
    const channels = flow.channels ?? [];
    const groups = flow.groups ?? [];
    const products = flow.products ?? [];

    return {
      id: flow.id,
      name: flow.name,
      description: flow.description,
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
      products: products.map((item) => ({
        productId: item.productId,
        productName: item.product?.name,
        price: item.product?.price,
      })),
      initialStatusConfig: flow.initialStatusConfig ?? null,
      createdAt: flow.createdAt,
      updatedAt: flow.updatedAt,
    };
  }

  private pickAssignedUsers(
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

  private async getAvailableUserIds(groupIds: string[]): Promise<string[]> {
    if (!groupIds.length) {
      return [];
    }

    const members = await this.groupMemberRepository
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

  private async buildUserSnapshot(
    groupIds: string[],
  ): Promise<AssignmentFlowUserDto[]> {
    if (!groupIds.length) {
      return [];
    }

    const members = await this.groupMemberRepository
      .createQueryBuilder("member")
      .leftJoinAndSelect("member.user", "user")
      .where("member.groupId IN (:...groupIds)", { groupIds })
      .andWhere("member.isAssignable = :assignable", { assignable: true })
      .andWhere(
        "(member.assignableAfter IS NULL OR member.assignableAfter <= NOW())",
      )
      .andWhere(
        "(member.assignableUntil IS NULL OR member.assignableUntil >= NOW())",
      )
      .getMany();

    const userMap = new Map<string, AssignmentFlowUserDto>();

    members.forEach((member) => {
      if (!member.userId) return;
      const existing = userMap.get(member.userId);
      const roleString = member.role as string; // Convert enum to string
      if (existing) {
        existing.groups.push({
          groupId: member.groupId,
          role: roleString,
        });
        return;
      }

      userMap.set(member.userId, {
        userId: member.userId,
        fullName: member.user?.fullName,
        username: member.user?.username,
        groups: [
          {
            groupId: member.groupId,
            role: roleString,
          },
        ],
      });
    });

    return Array.from(userMap.values());
  }

  private async loadGroups(groupIds: string[]): Promise<UserGroupEntity[]> {
    if (!groupIds.length) {
      return [];
    }
    return this.groupRepository.find({
      where: { id: In(groupIds) },
    });
  }

  private validateGroupTypesInConfig(
    config: FlowInitialStatusConfig | null | undefined,
    groups: UserGroupEntity[],
  ): void {
    if (!config) return;

    const selectedGroupTypes = new Set(groups.map((g) => g.type));

    const checkConfig = (
      item: { statusId: string; groupTypes?: UserGroupType[] } | null | undefined,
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

  private async assertChannelsAvailability(
    channelIds: string[],
    excludeFlowId?: string,
  ): Promise<void> {
    if (channelIds.length === 0) return;

    const query = this.flowChannelRepository
      .createQueryBuilder("flowChannel")
      .leftJoinAndSelect("flowChannel.flow", "flow")
      .leftJoinAndSelect("flowChannel.channel", "channel")
      .where("flowChannel.channelId IN (:...channelIds)", { channelIds });

    if (excludeFlowId) {
      query.andWhere("flowChannel.flowId <> :flowId", { flowId: excludeFlowId });
    }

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

}

