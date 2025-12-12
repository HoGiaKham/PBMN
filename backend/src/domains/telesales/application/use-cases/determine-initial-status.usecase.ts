import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesFlowAssignmentEntity } from "../../../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { DetermineInitialStatusDto } from "../dto/determine-initial-status.dto";
import { InitialStatusResult } from "../shared/types/assignment.types";

@Injectable()
export class DetermineInitialStatusUseCase {
  constructor(
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly flowRepository: Repository<TelesalesFlowAssignmentEntity>,
  ) {}

  /**
   * Execute use case: Xác định initial status từ flow config
   */
  async execute(
    dto: DetermineInitialStatusDto,
  ): Promise<InitialStatusResult | null> {
    const { flowId, isExistingCustomer } = dto;

    // Load flow nếu có flowId
    let flow: TelesalesFlowAssignmentEntity | null = null;
    if (flowId) {
      flow = await this.flowRepository.findOne({
        where: { id: flowId, isActive: true },
        relations: ["groups", "groups.group"],
      });
    }

    if (!flow) {
      return null;
    }

    const config = flow.initialStatusConfig;
    if (!config) {
      return null;
    }

    let statusItem: InitialStatusResult | null = null;

    if (isExistingCustomer && config.existingCustomer) {
      statusItem = {
        statusId: config.existingCustomer.statusId,
        groupTypes: config.existingCustomer.groupTypes,
      };
    } else if (!isExistingCustomer && config.newCustomer) {
      statusItem = {
        statusId: config.newCustomer.statusId,
        groupTypes: config.newCustomer.groupTypes,
      };
    } else if (config.default) {
      statusItem = {
        statusId: config.default.statusId,
        groupTypes: config.default.groupTypes,
      };
    }

    return statusItem;
  }
}
