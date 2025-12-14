import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannelWorkflow } from "./domain/entities/ad-channel-workflow.entity";
import { AdChannel } from "./domain/entities/ad-channel.entity";
import { Workflow } from "../workflow/entities/workflow.entity";

@Injectable()
export class AdChannelWorkflowsService {
  constructor(
    @InjectRepository(AdChannelWorkflow)
    private readonly acwRepo: Repository<AdChannelWorkflow>,

    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,

    @InjectRepository(Workflow)
    private readonly workflowRepo: Repository<Workflow>,
  ) {}

  /**
   * Lấy danh sách workflows được gán vào một adChannel cho đúng user
   */
  async getWorkflowsForChannel(
    userId: string,
    channelId: string,
  ): Promise<Workflow[]> {
    const channel = await this.adChannelRepo.findOne({
      where: { id: channelId },
      relations: ["accountAdChannels"], // giữ nguyên như bạn đang dùng
    });

    if (!channel) return [];

    const relations = await this.acwRepo.find({
      where: {
        userId,
        adChannel: { id: channelId },
      },
      relations: ["workflow"],
    });

    return relations.map((r) => r.workflow);
  }

  /**
   * Gán một workflow vào adChannel cho đúng user
   */
  async addWorkflowToChannel(
    userId: string,
    channelId: string,
    workflowId: string,
  ) {
    const channel = await this.adChannelRepo.findOneBy({ id: channelId });
    if (!channel) throw new NotFoundException("AdChannel không tồn tại");

    const normalizedWorkflowId = workflowId.trim();

    const workflow = await this.workflowRepo.findOneBy({
      id: normalizedWorkflowId,
    });
    if (!workflow) throw new NotFoundException("Workflow không tồn tại");

    // kiểm tra tồn tại theo (userId, channelId, workflowId)
    const existing = await this.acwRepo.findOne({
      where: {
        userId,
        adChannel: { id: channelId },
        workflow: { id: normalizedWorkflowId },
      },
    });
    if (existing) return existing;

    const relation = this.acwRepo.create({
      userId,
      adChannel: channel,
      workflow,
    });

    return this.acwRepo.save(relation);
  }

  /**
   * Gỡ workflow khỏi adChannel cho đúng user
   */
  async removeWorkflowFromChannel(
    userId: string,
    channelId: string,
    workflowId: string,
  ) {
    const normalizedWorkflowId = workflowId.trim();

    const relation = await this.acwRepo.findOne({
      where: {
        userId,
        adChannel: { id: channelId },
        workflow: { id: normalizedWorkflowId },
      },
    });

    if (!relation) {
      throw new NotFoundException(
        "Quan hệ AdChannel-Workflow không tồn tại hoặc đã bị xóa",
      );
    }

    await this.acwRepo.remove(relation);
    return { success: true };
  }
}
