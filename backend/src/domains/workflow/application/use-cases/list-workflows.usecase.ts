import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { Workflow } from "../../domain/entities/workflow.entity";

/**
 * Use case: Lấy danh sách tất cả workflows
 */
@Injectable()
export class ListWorkflowsUseCase {
  constructor(
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
  ) {}

  async execute(): Promise<Workflow[]> {
    return this.workflowRepo.find();
  }
}
