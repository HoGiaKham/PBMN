import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserGroupPermissionEntity } from "../entities/user-group-permission.entity";
import { IUserGroupPermissionRepository } from "./user-group-permission.repository.interface";

@Injectable()
export class UserGroupPermissionRepository
  implements IUserGroupPermissionRepository
{
  constructor(
    @InjectRepository(UserGroupPermissionEntity)
    private readonly repository: Repository<UserGroupPermissionEntity>,
  ) {}

  async findByGroupId(groupId: string): Promise<UserGroupPermissionEntity[]> {
    return this.repository.find({
      where: { groupId },
      relations: ["user", "grantedByUser"],
    });
  }

  async findByUserId(userId: string): Promise<UserGroupPermissionEntity[]> {
    return this.repository.find({
      where: { userId },
      relations: ["group"],
    });
  }

  async findByGroupIdAndUserId(
    groupId: string,
    userId: string,
  ): Promise<UserGroupPermissionEntity | null> {
    return this.repository.findOne({
      where: { groupId, userId },
      relations: ["user", "group"],
    });
  }

  async create(
    data: Partial<UserGroupPermissionEntity>,
  ): Promise<UserGroupPermissionEntity> {
    const permission = this.repository.create(data);
    return this.repository.save(permission);
  }

  async update(
    id: string,
    data: Partial<UserGroupPermissionEntity>,
  ): Promise<UserGroupPermissionEntity> {
    await this.repository.update(id, data);
    const permission = await this.repository.findOne({
      where: { id },
      relations: ["user", "group"],
    });
    if (!permission) {
      throw new Error(`UserGroupPermission with id ${id} not found`);
    }
    return permission;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}

