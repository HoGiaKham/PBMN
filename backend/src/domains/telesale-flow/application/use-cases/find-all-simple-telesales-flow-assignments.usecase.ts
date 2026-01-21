import { Injectable, Inject } from "@nestjs/common";
import { ITelesalesFlowAssignmentRepository } from "../../domain/repositories/telesales-flow-assignment.repository.interface";
import { TelesalesFlowAssignmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesFlowAssignmentEntity } from "../../domain/entities/telesales-flow-assignment.entity";

@Injectable()
export class FindAllSimpleTelesalesFlowAssignmentsUseCase {
  constructor(
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly flowRepository: ITelesalesFlowAssignmentRepository,
  ) {}

  async execute(): Promise<TelesalesFlowAssignmentEntity[]> {
    const flows = await this.flowRepository.findAllSimple();
    return flows;
  }
}
