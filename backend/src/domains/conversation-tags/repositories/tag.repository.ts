import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { BaseRepository } from "src/common/base/base.repository";
import { TagEntity } from "../entities/tag.entity";
import { ITagRepository } from "./tag.repository.interface";

/**
 * TypeORM implementation của ITagRepository
 */
@Injectable()
export class TagRepository extends BaseRepository<TagEntity> implements ITagRepository {
  constructor(
    @InjectRepository(TagEntity)
    protected readonly repository: Repository<TagEntity>,
  ) {
    super(repository);
  }

  async findByNameAndChannelId(name: string, channelId: number): Promise<TagEntity | null> {
    return this.repository.findOne({
      where: { name, channelId },
      relations: ["creator"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
      },
    });
  }

  async findByChannelId(channelId: number): Promise<TagEntity[]> {
    return this.repository.find({
      where: { channelId },
      relations: ["creator"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
      },
      order: { createdAt: "DESC" },
    });
  }

  async findByChannelIds(channelIds: number[]): Promise<TagEntity[]> {
    if (channelIds.length === 0) {
      return [];
    }

    return this.repository.find({
      where: { channelId: In(channelIds) },
      relations: ["creator"],
      select: {
        creator: {
          id: true,
          username: true,
          fullName: true,
        },
      },
      order: { createdAt: "DESC" },
    });
  }
}

