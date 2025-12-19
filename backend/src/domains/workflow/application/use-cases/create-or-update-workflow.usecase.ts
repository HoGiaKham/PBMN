import { InjectRepository } from "@nestjs/typeorm";
import { Injectable, NotFoundException } from "@nestjs/common";
import { Not, Repository } from "typeorm";
import { Workflow } from "../../domain/entities/workflow.entity";
import { CreateOrUpdateWorkflowDto } from "../dto/create-workflow.dto";
import { WorkflowProducer } from "src/interfaces/queue/producers/workflow.producer";
import { ScheduleType } from "../../types/enums/schedule.type";
import { Condition, ConditionGroup } from "../../types/condition.type";

/**
 * Use case: Tạo hoặc cập nhật workflow
 */
@Injectable()
export class CreateOrUpdateWorkflowUseCase {
  constructor(
    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
    private readonly workflowProducer: WorkflowProducer,
  ) {}

  async execute(
    userId: string,
    dto: CreateOrUpdateWorkflowDto,
  ): Promise<Workflow> {
    let workflow: Workflow | null;
    const normalizedId =
      dto.id !== undefined && dto.id !== null
        ? typeof dto.id === "string"
          ? dto.id.trim()
          : String(dto.id)
        : undefined;
    const isUpdate = !!normalizedId;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id: _ignoredId, ...dtoWithoutId } = dto;

    // snapshot dữ liệu cũ để cleanup job
    let oldScheduleType: ScheduleType | null = null;
    let oldTime: string | null = null;
    let oldRepeatJobKey: string | null = null;

    if (isUpdate) {
      const existing = await this.workflowRepo.findOneBy({ id: normalizedId });
      if (!existing) {
        throw new NotFoundException(`Workflow with id ${dto.id} not found`);
      }

      oldScheduleType = existing.scheduleType;
      oldTime = existing.time;
      oldRepeatJobKey = existing.repeatJobKey;

      this.workflowRepo.merge(existing, {
        ...dtoWithoutId,
        metadata: this.buildMetadata(dto),
        updatedBy: userId,
      });
      workflow = existing;
    } else {
      workflow = this.workflowRepo.create({
        ...dtoWithoutId,
        metadata: this.buildMetadata(dto),
        createdBy: userId,
      });
    }

    const result = await this.workflowRepo.save(workflow);

    // ---------------------------
    // ALWAYS cleanup old job if necessary
    // ---------------------------
    if (isUpdate && oldScheduleType && oldTime && oldRepeatJobKey) {
      const stillExist = await this.workflowRepo.exists({
        where: {
          scheduleType: oldScheduleType,
          time: oldTime,
          id: Not(result.id),
        },
      });
      if (!stillExist) {
        await this.workflowProducer.removeRepeatableJob(oldRepeatJobKey);
      }
    }

    // ---------------------------
    // Setup job cho workflow hiện tại
    // ---------------------------
    // Nếu RUN_IMMEDIATELY → không cần job
    if (dto.scheduleType === ScheduleType.RUN_IMMEDIATELY || !dto.time) {
      if (result.repeatJobKey) {
        this.workflowRepo.merge(result, { repeatJobKey: undefined });
        await this.workflowRepo.save(result);
      }
      return result;
    }

    // Nếu là scheduler → check nhóm mới
    const sameGroup = await this.workflowRepo.find({
      where: {
        scheduleType: dto.scheduleType,
        time: dto.time,
        id: Not(result.id),
      },
    });

    let jobRes: { repeatJobKey: string } | null = null;

    if (sameGroup.length > 0) {
      // reuse jobId từ workflow khác
      const any = sameGroup.find((w) => w.repeatJobKey);
      if (any) {
        jobRes = { repeatJobKey: any.repeatJobKey };
      }
    }

    if (!jobRes) {
      // không có ai cùng nhóm -> enqueue job mới
      const job = await this.workflowProducer.enqueueAutomationRepeatable({
        trigger: "scheduler",
        scheduleType: dto.scheduleType,
        time: dto.time,
      });
      if (job?.repeatJobKey) {
        jobRes = { repeatJobKey: job.repeatJobKey };
      }
    }

    if (jobRes) {
      this.workflowRepo.merge(result, {
        repeatJobKey: jobRes.repeatJobKey,
      });
      await this.workflowRepo.save(result);
    }

    return result;
  }

  private buildMetadata(dto: CreateOrUpdateWorkflowDto) {
    const keys = this.getWorkflowSourceKeys(dto.nodes);
    const fields = this.buildFacebookFieldsFromKeys(keys);
    const nodes = this.mapNodesById(dto.nodes);
    const edges = this.mapEdgesBySource(dto.edges);
    return { ...dto.metadata, keys, fields, nodes, edges };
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
