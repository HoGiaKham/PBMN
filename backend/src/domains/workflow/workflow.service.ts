import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CreateOrUpdateWorkflowDto } from "./dto/create-workflow.dto";
import { Workflow } from "./entities/workflow.entity";

@Injectable()
export class WorkflowService {
  constructor(
    @InjectRepository(Workflow)
    private repo: Repository<Workflow>,
  ) {}

  async findAll() {
    return this.repo.find();
  }

  async findOne(id: number) {
    const workflow = await this.repo.findOneBy({ id });
    if (!workflow) {
      throw new NotFoundException(`Workflow with id ${id} not found`);
    }
    return workflow;
  }

  async createOrUpdate(userId: number, dto: CreateOrUpdateWorkflowDto) {
    let workflow: Workflow | null;

    if (dto.id) {
      // update
      workflow = await this.repo.findOneBy({ id: dto.id });
      if (!workflow) {
        throw new NotFoundException(`Workflow with id ${dto.id} not found`);
      }

      console.log(dto.nodes);

      this.repo.merge(workflow, {
        ...dto,
        updatedBy: userId, // gán người cập nhật
      });
    } else {
      // create
      workflow = this.repo.create({
        ...dto,
        createdBy: userId, // gán người tạo
      });
    }

    return this.repo.save(workflow);
  }
}
