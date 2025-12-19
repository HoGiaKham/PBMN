import { InjectRepository } from "@nestjs/typeorm";
import { Injectable, NotFoundException } from "@nestjs/common";
import { Repository } from "typeorm";
import { Workflow } from "../../domain/entities/workflow.entity";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";

/**
 * Use case: Xóa workflow
 */
@Injectable()
export class DeleteWorkflowUseCase {
  constructor(
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
    private readonly workflowProducer: WorkflowProducer,
  ) {}

  async execute(id: string): Promise<{ id: string }> {
    const normalizedId = id.trim();
    // lấy workflow trước khi xóa
    const workflow = await this.workflowRepo.findOneBy({ id: normalizedId });
    if (!workflow) {
      throw new NotFoundException(`Workflow with id ${id} not found`);
    }

    // nếu workflow có repeatJobKey thì xóa scheduler trên Redis
    if (workflow.repeatJobKey) {
      await this.workflowProducer.removeRepeatableJob(workflow.repeatJobKey);
    }

    // xóa trong DB
    const result = await this.workflowRepo.delete(normalizedId);
    if (!result.affected) {
      throw new NotFoundException(`Workflow with id ${id} not found`);
    }

    return { id: normalizedId };
  }
}
