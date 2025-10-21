import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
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

  async findByName(name: string): Promise<TagEntity | null> {
    return this.repository.findOne({
      where: { name },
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

  async findAllTags(): Promise<TagEntity[]> {
    return this.repository.find({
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

