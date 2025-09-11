import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdChannelWorkflow } from "./entities/ad-channel-workflow.entity";
import { AdChannel } from "./entities/ad-channel.entity";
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
   * Lấy danh sách workflows được gán vào một adChannel
   */
  async getWorkflowsForChannel(channelId: number): Promise<Workflow[]> {
    const channel = await this.adChannelRepo.findOne({
      where: { id: channelId },
      relations: ["accountAdChannels"], // giữ logic giống ad_channel
    });

    if (!channel) return [];

    const relations = await this.acwRepo.find({
      where: { adChannel: { id: channelId } },
      relations: ["workflow"],
    });

    return relations.map((r) => r.workflow);
  }

  /**
   * Gán một workflow vào adChannel
   */
  async addWorkflowToChannel(channelId: number, workflowId: number) {
    const channel = await this.adChannelRepo.findOneBy({ id: channelId });
    if (!channel) throw new NotFoundException("AdChannel không tồn tại");

    const workflow = await this.workflowRepo.findOneBy({ id: workflowId });
    if (!workflow) throw new NotFoundException("Workflow không tồn tại");

    const existing = await this.acwRepo.findOne({
      where: { adChannel: { id: channelId }, workflow: { id: workflowId } },
    });
    if (existing) return existing;

    const relation = this.acwRepo.create({
      adChannel: channel,
      workflow,
    });

    return this.acwRepo.save(relation);
  }

  /**
   * Gỡ workflow khỏi adChannel
   */
  async removeWorkflowFromChannel(channelId: number, workflowId: number) {
    const relation = await this.acwRepo.findOne({
      where: { adChannel: { id: channelId }, workflow: { id: workflowId } },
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
