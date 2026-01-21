import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { TelesalesFlowAssignmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { Repository } from "typeorm";
import { ITelesalesFlowAssignmentRepository } from "../../domain/repositories/telesales-flow-assignment.repository.interface";
import { TelesalesFlowAssignmentProductEntity } from "../../domain/entities/telesales-flow-assignment-product.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentUserPermissionEntity } from "../../domain/entities/telesales-flow-assignment-user-permission.entity";
import { TelesalesFlowAssignmentDetailDto } from "../dto/telesales-flow-assignment-response.dto";
import { TelesalesFlowAssignmentHelper } from "../helpers/telesales-flow-assignment.helper";

@Injectable()
export class FindTelesalesFlowAssignmentUseCase {
  constructor(
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly flowRepository: ITelesalesFlowAssignmentRepository,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    @InjectRepository(TelesalesFlowAssignmentUserPermissionEntity)
    private readonly userPermissionRepository: Repository<TelesalesFlowAssignmentUserPermissionEntity>,
    @InjectRepository(TelesalesFlowAssignmentProductEntity)
    private readonly flowProductRepository: Repository<TelesalesFlowAssignmentProductEntity>,
  ) {}

  async execute(id: string): Promise<TelesalesFlowAssignmentDetailDto> {
    const flow = await this.flowRepository.findById(id);

    if (!flow) {
      throw new NotFoundException(
        `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
      );
    }

    // Load products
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

    // Map products vào flow object
    Object.assign(flow, {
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
    const flowUsers = await this.flowUserRepository.find({
      where: { flowId: id },
      select: ["userId", "isEnabled", "canReceiveTasks", "canManageTasks"],
      relations: ["user"],
    });

    // assignedUserIds chỉ chứa users có isEnabled = true VÀ canReceiveTasks = true
    const activeUsers = flowUsers.filter(
      (u) => u.isEnabled === true && u.canReceiveTasks === true,
    );
    flow.assignedUserIds = activeUsers.map((u) => u.userId);

    const summary = TelesalesFlowAssignmentHelper.mapFlowToSummary(flow);

    // Thêm userResponsibilities vào detail response
    const userResponsibilities = flowUsers.map((u) => ({
      userId: u.userId,
      canReceiveTasks: u.canReceiveTasks,
      canManageTasks: u.canManageTasks,
      isEnabled: u.isEnabled,
    }));

    // Load manageOrdersUsers từ userPermissions table (filter canManageOrders = true)
    const userPermissionsData = await this.userPermissionRepository.find({
      where: { flowId: id, canManageOrders: true },
      select: ["userId"],
      relations: ["user"],
    });
    const manageOrdersUsers = userPermissionsData.map((u) => ({
      userId: u.userId,
      fullName: (u.user as any)?.fullName ?? null,
      username: (u.user as any)?.username ?? null,
    }));

    return {
      ...summary,
      userResponsibilities,
      manageOrdersUsers,
    };
  }
}
