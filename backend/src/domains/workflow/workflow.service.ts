import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CreateOrUpdateWorkflowDto } from "./dto/create-workflow.dto";
import { Workflow } from "./entities/workflow.entity";
import {
  buildFacebookFieldsFromKeys,
  getWorkflowSourceKeys,
  mapEdgesBySource,
  mapNodesById,
} from "./types";

@Injectable()
export class WorkflowService {
  constructor(
    @InjectRepository(Workflow)
    private repo: Repository<Workflow>,
  ) {}

  async findAll() {
    return this.repo.find();
  }

  async findAllByRunning() {
    return this.repo.find({
      where: { isRunning: true },
    });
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

    const keys = getWorkflowSourceKeys(dto.nodes);
    const fields = buildFacebookFieldsFromKeys(keys);
    const nodes = mapNodesById(dto.nodes);
    const edges = mapEdgesBySource(dto.edges);
    const metadata = { keys, fields, nodes, edges };

    if (dto.id) {
      // update
      workflow = await this.repo.findOneBy({ id: dto.id });
      if (!workflow) {
        throw new NotFoundException(`Workflow with id ${dto.id} not found`);
      }

      this.repo.merge(workflow, {
        ...dto,
        metadata,
        updatedBy: userId,
      });
    } else {
      // create
      workflow = this.repo.create({
        ...dto,
        metadata,
        createdBy: userId,
      });
    }

    return this.repo.save(workflow);
  }

  async delete(id: number) {
    const result = await this.repo.delete(id); // hard delete
    if (!result.affected) {
      throw new NotFoundException(`Workflow with id ${id} not found`);
    }
    return { id };
  }
}
