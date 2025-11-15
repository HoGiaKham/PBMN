import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserGroupLogEntity } from "../entities/user-group-log.entity";
import { IUserGroupLogRepository } from "./user-group-log.repository.interface";

@Injectable()
export class UserGroupLogRepository implements IUserGroupLogRepository {
  constructor(
    @InjectRepository(UserGroupLogEntity)
    private readonly repository: Repository<UserGroupLogEntity>,
  ) {}

  async findByGroupId(groupId: string): Promise<UserGroupLogEntity[]> {
    return this.repository.find({
      where: { groupId },
      relations: ["user"],
      order: { createdAt: "DESC" },
    });
  }

  async create(
    data: Partial<UserGroupLogEntity>,
  ): Promise<UserGroupLogEntity> {
    const log = this.repository.create(data);
    return this.repository.save(log);
  }
}

