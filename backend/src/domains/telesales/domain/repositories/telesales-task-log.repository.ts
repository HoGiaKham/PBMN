import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TelesalesTaskLogEntity } from "../entities/telesales-task-log.entity";
import { ITelesalesTaskLogRepository } from "./telesales-task-log.repository.interface";

@Injectable()
export class TelesalesTaskLogRepository implements ITelesalesTaskLogRepository {
  constructor(
    @InjectRepository(TelesalesTaskLogEntity)
    private readonly repository: Repository<TelesalesTaskLogEntity>,
  ) {}

  async findByTaskId(taskId: string): Promise<TelesalesTaskLogEntity[]> {
    return this.repository.find({
      where: { taskId },
      relations: ["user", "fromStatus", "toStatus"],
      order: { createdAt: "DESC" },
    });
  }

  async findByUserId(
    userId: string,
    limit: number = 20,
  ): Promise<TelesalesTaskLogEntity[]> {
    return this.repository.find({
      where: { userId },
      relations: ["user", "fromStatus", "toStatus", "task"],
      order: { createdAt: "DESC" },
      take: limit,
    });
  }

  async create(
    data: Partial<TelesalesTaskLogEntity>,
  ): Promise<TelesalesTaskLogEntity> {
    const log = this.repository.create(data);
    return this.repository.save(log);
  }
}
