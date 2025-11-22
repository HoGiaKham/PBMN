import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserGroupEntity } from "../entities/user-group.entity";
import { IUserGroupRepository } from "./user-group.repository.interface";

@Injectable()
export class UserGroupRepository implements IUserGroupRepository {
  constructor(
    @InjectRepository(UserGroupEntity)
    private readonly repository: Repository<UserGroupEntity>,
  ) {}

  async findAll(params: {
    type?: string;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: UserGroupEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { type, isActive, search, page = 1, limit = 20 } = params;

    const queryBuilder = this.repository.createQueryBuilder("group");

    if (type) {
      queryBuilder.andWhere("group.type = :type", { type });
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere("group.isActive = :isActive", { isActive });
    }

    if (search) {
      queryBuilder.andWhere(
        "(group.name ILIKE :search OR group.description ILIKE :search)",
        { search: `%${search}%` },
      );
    }

    const skip = (page - 1) * limit;
    queryBuilder
      .select([
        // UserGroupEntity fields (exclude importMetadata)
        "group.id",
        "group.createdAt",
        "group.updatedAt",
        "group.name",
        "group.description",
        "group.type",
        "group.createdBy",
        "group.isActive",
        "group.config",
      ])
      .leftJoin("group.creator", "creator")
      .addSelect([
        // Creator User fields (exclude password, importMetadata)
        "creator.id",
        "creator.createdAt",
        "creator.updatedAt",
        "creator.username",
        "creator.fullName",
        "creator.isActive",
      ])
      .leftJoinAndSelect("group.members", "members")
      .leftJoin("members.user", "memberUser")
      .addSelect([
        // Member User fields (exclude password, importMetadata)
        "memberUser.id",
        "memberUser.createdAt",
        "memberUser.updatedAt",
        "memberUser.username",
        "memberUser.fullName",
        "memberUser.isActive",
      ])
      .skip(skip)
      .take(limit)
      .orderBy("group.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<UserGroupEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ["creator", "members", "members.user", "members.addedByUser"],
    });
  }

  async create(data: Partial<UserGroupEntity>): Promise<UserGroupEntity> {
    const group = this.repository.create(data);
    return this.repository.save(group);
  }

  async update(
    id: string,
    data: Partial<UserGroupEntity>,
  ): Promise<UserGroupEntity> {
    await this.repository.update(id, data);
    const group = await this.repository.findOne({
      where: { id },
      relations: ["creator", "members", "members.user"],
    });
    if (!group) {
      throw new Error(`UserGroup with id ${id} not found`);
    }
    return group;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
