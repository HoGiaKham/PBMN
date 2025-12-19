import { InjectRepository } from "@nestjs/typeorm";
import { Injectable, NotFoundException } from "@nestjs/common";
import { Repository } from "typeorm";
import { Workflow } from "../../domain/entities/workflow.entity";

/**
 * Use case: Tìm workflow theo ID
 */
@Injectable()
export class FindWorkflowByIdUseCase {
  constructor(
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
  ) {}

  async execute(id: string): Promise<Workflow> {
    const normalizedId = id.trim();
    const workflow = await this.workflowRepo.findOneBy({ id: normalizedId });
    if (!workflow) {
      throw new NotFoundException(`Workflow with id ${id} not found`);
    }
    return workflow;
  }
}
