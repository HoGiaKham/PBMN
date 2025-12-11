import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { ITelesalesFlowAssignmentRepository } from "../../domain/repositories/telesales-flow-assignment.repository.interface";
import { TelesalesFlowAssignmentRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class DeleteTelesalesFlowAssignmentUseCase {
  constructor(
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly flowRepository: ITelesalesFlowAssignmentRepository,
  ) {}

  async execute(id: string): Promise<void> {
    const flow = await this.flowRepository.findById(id);
    if (!flow) {
      throw new NotFoundException(
        `Không tìm thấy cấu hình luồng phân phối với id ${id}`,
      );
    }
    await this.flowRepository.delete(id);
  }
}

