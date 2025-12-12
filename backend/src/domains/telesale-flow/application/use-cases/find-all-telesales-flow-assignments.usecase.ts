import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { ITelesalesFlowAssignmentRepository } from "../../domain/repositories/telesales-flow-assignment.repository.interface";
import { TelesalesFlowAssignmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesFlowAssignmentUserEntity } from "../../domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentProductEntity } from "../../domain/entities/telesales-flow-assignment-product.entity";
import { TelesalesFlowAssignmentSummaryDto } from "../dto/telesales-flow-assignment-response.dto";
import { TelesalesFlowAssignmentHelper } from "../helpers/telesales-flow-assignment.helper";

@Injectable()
export class FindAllTelesalesFlowAssignmentsUseCase {
  constructor(
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly flowRepository: ITelesalesFlowAssignmentRepository,
    @InjectRepository(TelesalesFlowAssignmentUserEntity)
    private readonly flowUserRepository: Repository<TelesalesFlowAssignmentUserEntity>,
    @InjectRepository(TelesalesFlowAssignmentProductEntity)
    private readonly flowProductRepository: Repository<TelesalesFlowAssignmentProductEntity>,
  ) {}

  async execute(): Promise<TelesalesFlowAssignmentSummaryDto[]> {
    const flows = await this.flowRepository.findAll();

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
    const flowProducts =
      flowIds.length > 0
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
          product: fp.product
            ? {
                id: fp.product.id,
                name: fp.product.name,
                price: fp.product.price,
              }
            : null,
        })),
      });

      return TelesalesFlowAssignmentHelper.mapFlowToSummary(flow);
    });
  }
}
