import { InjectQueue } from "@nestjs/bullmq";
import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Queue } from "bullmq";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { QUEUES } from "src/shared/value-objects/queue.constants";
import { In, Repository } from "typeorm";
import { CreateOrUpdateWorkflowDto } from "./dto/create-workflow.dto";
import { Workflow } from "./entities/workflow.entity";
import { Condition, ConditionGroup, ScheduleType } from "./types";
import { SchedulerJobInfo } from "./types/scheduler-job-info.type";

@Injectable()
export class WorkflowService {
  constructor(
    @InjectRepository(Workflow)
    private repo: Repository<Workflow>,
    private readonly procedure: WorkflowProducer,
    @InjectQueue(QUEUES.WORKFLOW) private readonly queue: Queue,
  ) {}

  /**
   * Lấy danh sách tất cả repeatable jobs (scheduler) trong queue WORKFLOW
   */
  async listSchedulers(): Promise<SchedulerJobInfo[]> {
    return await this.queue.getJobSchedulers();
  }

  /**
   * Lấy danh sách tất cả repeatable jobs (scheduler) trong queue WORKFLOW
   */
  async removeSchedulers(repeatJobKey: string): Promise<HttpResult> {
    try {
      await this.queue.removeJobScheduler(repeatJobKey);
      return { success: true, message: "Xóa thành công" };
    } catch (error) {
      return { success: false, message: "Xóa thất bại", data: error.message };
    }
  }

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

    const keys = this.getWorkflowSourceKeys(dto.nodes);
    const fields = this.buildFacebookFieldsFromKeys(keys);
    const nodes = this.mapNodesById(dto.nodes);
    const edges = this.mapEdgesBySource(dto.edges);
    const metadata = {
      ...dto.metadata,
      keys,
      fields,
      nodes,
      edges,
    };
    // console.debug(metadata, { depth: null });
    if (dto.id) {
      // update
      workflow = await this.repo.findOneBy({ id: dto.id });
      if (!workflow) {
        throw new NotFoundException(`Workflow with id ${dto.id} not found`);
      }

      if (workflow.repeatJobKey) {
        await this.procedure.removeRepeatableJob(workflow.repeatJobKey);
      }

      this.repo.merge(workflow, {
        ...dto,
        metadata,
        updatedBy: userId,
        jobId: undefined,
        repeatJobKey: undefined,
      });
    } else {
      // create
      workflow = this.repo.create({
        ...dto,
        metadata,
        createdBy: userId,
        jobId: undefined,
        repeatJobKey: undefined,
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

      this.repo.merge(workflow, {
        jobId: res.id,
        repeatJobKey: res?.repeatJobKey,
      });
      await this.repo.save(workflow);
    }

    return result;
  }

  async delete(id: number) {
    // lấy workflow trước khi xóa
    const workflow = await this.repo.findOneBy({ id });
    if (!workflow) {
      throw new NotFoundException(`Workflow with id ${id} not found`);
    }

    // nếu workflow có repeatJobKey thì xóa scheduler trên Redis
    if (workflow.repeatJobKey) {
      await this.procedure.removeRepeatableJob(workflow.repeatJobKey);
    }

    // xóa trong DB
    const result = await this.repo.delete(id);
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

  // Lấy keys từ condition/group, dưới dạng "source.key"
  private extractSourceKeys(node: Condition | ConditionGroup): string[] {
    if ((node as ConditionGroup).type === "group") {
      return (node as ConditionGroup).children.flatMap((child) =>
        this.extractSourceKeys(child),
      );
    } else {
      const c = node as Condition;
      if (c.sources && c.sources.length > 0) {
        return c.sources.map((s) => `${s}.${c.key}`);
      }
      if (c.key === undefined || c.key === null) return [];
      return [c.key];
    }
  }

  // Lấy toàn bộ source.key trong workflow
  private getWorkflowSourceKeys(nodes: any[]): string[] {
    const keys: string[] = [];
    for (const node of nodes) {
      const conditionRoot = node?.data?.condition;
      if (conditionRoot) {
        keys.push(...this.extractSourceKeys(conditionRoot));
      }
    }
    return Array.from(new Set(keys)); // bỏ trùng
  }

  private buildFacebookFieldsFromKeys(
    keys: string[],
    opts: {
      insightsParams?: string;
      ensureCampaignId?: boolean;
      timeIncrement?: number | "lifetime";
      datePreset?: string;
    } = {},
  ): Record<
    | "campaign"
    | "adset"
    | "ad"
    | "insights"
    | "campaignFields"
    | "adsetFields"
    | "adFields",
    string
  > {
    const {
      insightsParams,
      ensureCampaignId = true,
      timeIncrement = 1,
      datePreset = "maximum",
    } = opts;

    const grouped: Record<string, Set<string>> = {};

    for (const k of keys) {
      const [src, field] = k.split(".");
      if (!src || !field) continue;
      if (!grouped[src]) grouped[src] = new Set();
      grouped[src].add(field);
    }

    // campaigns luôn có id
    if (ensureCampaignId) {
      if (!grouped["campaigns"]) grouped["campaigns"] = new Set();
      grouped["campaigns"].add("id");
    }

    // build insight trước
    let insightPart = "";
    if (grouped["insights"]) {
      const fields = Array.from(grouped["insights"]).join(",");
      let head = "insights";
      if (insightsParams) head += `.${insightsParams}`;
      if (datePreset) head += `.date_preset(${datePreset})`;
      if (timeIncrement) head += `.time_increment(${timeIncrement})`;
      insightPart = `${head}{${fields}}`;
    }

    const buildPart = (src: string): string => {
      const fields = grouped[src] ? Array.from(grouped[src]).join(",") : "";
      if (fields && insightPart) {
        return `${src}{${fields},${insightPart}}`;
      } else if (fields) {
        return `${src}{${fields}}`;
      } else if (insightPart) {
        return `${src}{${insightPart}}`;
      }
      return `${src}{}`;
    };

    const buildInner = (src: string): string => {
      const fields = grouped[src] ? Array.from(grouped[src]).join(",") : "";
      if (fields && insightPart) {
        return `${fields},${insightPart}`;
      } else if (fields) {
        return fields;
      } else if (insightPart) {
        return insightPart;
      }
      return "";
    };

    return {
      campaign: buildPart("campaigns"),
      adset: buildPart("adsets"),
      ad: buildPart("ads"),
      insights: insightPart,

      campaignFields: buildInner("campaigns"),
      adsetFields: buildInner("adsets"),
      adFields: buildInner("ads"),
    };
  }

  private mapNodesById(
    nodes: any[],
  ): Record<string, { type: string; data: any }> {
    return nodes.reduce(
      (acc, node) => {
        acc[node.id] = {
          id: node.id,
          type: node.type,
          data: node.data,
        };
        return acc;
      },
      {} as Record<string, { type: string; data: any }>,
    );
  }

  private mapEdgesBySource(
    edges: any[],
  ): Record<string, { target: string; type: string }[]> {
    return edges.reduce(
      (acc, edge) => {
        const entry = {
          target: edge.target,
          type: edge.data?.type ?? "continue",
        };
        if (!acc[edge.source]) {
          acc[edge.source] = [entry];
        } else {
          acc[edge.source].push(entry);
        }
        return acc;
      },
      {} as Record<string, { target: string; type: string }[]>,
    );
  }
}
