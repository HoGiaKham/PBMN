import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { CreateOrUpdateWorkflowDto } from "./dto/create-workflow.dto";
import { Workflow } from "./entities/workflow.entity";
import {
  buildFacebookFieldsFromKeys,
  getWorkflowSourceKeys,
  mapEdgesBySource,
  mapNodesById,
  ScheduleType,
} from "./types";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@Injectable()
export class WorkflowService {
  constructor(
    @InjectRepository(Workflow)
    private repo: Repository<Workflow>,
    private readonly procedure: WorkflowProducer,
  ) {}

  async findAll() {
    return this.repo.find();
  }

  async findAllByRunning(ids?: number[]) {
    const where: any = { isRunning: true };

    if (ids && ids.length > 0) {
      where.id = In(ids);
    } else {
      where.scheduleType = ScheduleType.RUN_IMMEDIATELY;
    }

    return this.repo.find({ where });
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

      if (workflow.jobId) {
        await this.procedure.removeRepeatableJob(workflow.jobId);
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

    const result = await this.repo.save(workflow);

    if (dto.scheduleType !== ScheduleType.RUN_IMMEDIATELY && !!dto?.time) {
      const res = await this.procedure.enqueueAutomationRepeatable({
        trigger: "scheduler",
        workflows: [result.id],
        scheduleType: workflow.scheduleType,
        time: dto.time,
      });

      if (!res?.id) {
        throw new InternalServerErrorException(
          `Failed to enqueue repeatable job for workflow id ${result.id}`,
        );
      }

      this.repo.merge(workflow, { jobId: res.id });
      await this.repo.save(workflow);
    }

    return result;
  }

  async delete(id: number) {
    const result = await this.repo.delete(id); // hard delete
    if (!result.affected) {
      throw new NotFoundException(`Workflow with id ${id} not found`);
    }
    return { id };
  }

  async run(workflows: number[]): Promise<HttpResult> {
    const result = await this.procedure.enqueueAutomation({
      trigger: "default",
      workflows: workflows,
    });
    return { success: true, message: "Chạy workflow thành công", data: result };
  }
}
