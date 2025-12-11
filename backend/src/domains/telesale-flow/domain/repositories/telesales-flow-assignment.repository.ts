import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesFlowAssignmentEntity } from "../../entities/telesales-flow-assignment.entity";
import { ITelesalesFlowAssignmentRepository } from "./telesales-flow-assignment.repository.interface";

@Injectable()
export class TelesalesFlowAssignmentRepository
  implements ITelesalesFlowAssignmentRepository
{
  constructor(
    @InjectRepository(TelesalesFlowAssignmentEntity)
    private readonly repository: Repository<TelesalesFlowAssignmentEntity>,
  ) {}

  async findAll(): Promise<TelesalesFlowAssignmentEntity[]> {
    return this.repository.find({
      order: { updatedAt: "DESC" },
      relations: [
        "channels",
        "channels.channel",
        "groups",
        "groups.group",
      ],
      select: {
        id: true,
        name: true,
        description: true,
        isActive: true,
        assignedUserIds: true,
        initialStatusConfig: true,
        createdAt: true,
        updatedAt: true,
        channels: {
          id: true,
          flowId: true,
          channelId: true,
          channel: {
            id: true,
            providerName: true,
            providerId: true,
          },
        },
        groups: {
          id: true,
          flowId: true,
          groupId: true,
          group: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async findById(id: string): Promise<TelesalesFlowAssignmentEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: [
        "channels",
        "channels.channel",
        "groups",
        "groups.group",
      ],
      select: {
        id: true,
        name: true,
        description: true,
        isActive: true,
        assignedUserIds: true,
        initialStatusConfig: true,
        createdAt: true,
        updatedAt: true,
        channels: {
          id: true,
          flowId: true,
          channelId: true,
          channel: {
            id: true,
            providerName: true,
            providerId: true,
          },
        },
        groups: {
          id: true,
          flowId: true,
          groupId: true,
          group: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async create(
    data: Partial<TelesalesFlowAssignmentEntity>,
  ): Promise<TelesalesFlowAssignmentEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<TelesalesFlowAssignmentEntity>,
  ): Promise<TelesalesFlowAssignmentEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`TelesalesFlowAssignment with id ${id} not found`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findFlowByChannelId(
    channelId: string,
  ): Promise<TelesalesFlowAssignmentEntity | null> {
    // This will be handled by channel repository
    return null;
  }
}

