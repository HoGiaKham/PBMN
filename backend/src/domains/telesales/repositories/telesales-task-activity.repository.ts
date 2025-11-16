import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesTaskActivityEntity } from "../entities/telesales-task-activity.entity";
import { ITelesalesTaskActivityRepository } from "./telesales-task-activity.repository.interface";

@Injectable()
export class TelesalesTaskActivityRepository
  implements ITelesalesTaskActivityRepository
{
  constructor(
    @InjectRepository(TelesalesTaskActivityEntity)
    private readonly repository: Repository<TelesalesTaskActivityEntity>,
  ) {}

  async findByFromStatusId(
    fromStatusId: string,
  ): Promise<TelesalesTaskActivityEntity[]> {
    return this.repository.find({
      where: { fromStatusId, isActive: true },
      relations: ["fromStatus", "toStatus"],
      order: { orderIndex: "ASC" },
    });
  }

  async findById(id: string): Promise<TelesalesTaskActivityEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["fromStatus", "toStatus"],
    });
  }

  async create(
    data: Partial<TelesalesTaskActivityEntity>,
  ): Promise<TelesalesTaskActivityEntity> {
    const activity = this.repository.create(data);
    return this.repository.save(activity);
  }

  async update(
    id: string,
    data: Partial<TelesalesTaskActivityEntity>,
  ): Promise<TelesalesTaskActivityEntity> {
    await this.repository.update(id, data);
    const activity = await this.repository.findOne({ where: { id } });
    if (!activity) {
      throw new Error(`TelesalesTaskActivity with id ${id} not found`);
    }
    return activity;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findAll(): Promise<TelesalesTaskActivityEntity[]> {
    return this.repository.find({
      relations: ["fromStatus", "toStatus"],
      order: { orderIndex: "ASC" },
    });
  }

  /**
   * Tìm activity có isInitial = true (activity bắt đầu)
   */
  async findInitialActivity(): Promise<TelesalesTaskActivityEntity | null> {
    return this.repository.findOne({
      where: { isInitial: true, isActive: true },
      relations: ["fromStatus", "toStatus"],
    });
  }
}

