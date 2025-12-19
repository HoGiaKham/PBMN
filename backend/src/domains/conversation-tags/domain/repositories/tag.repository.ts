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
export class TagRepository
  extends BaseRepository<TagEntity>
  implements ITagRepository
{
  constructor(
    @InjectRepository(TagEntity)
    protected readonly repository: Repository<TagEntity>,
  ) {
    super(repository);
  }

  async findByNameAndChannelId(
    name: string,
    channelId: string,
  ): Promise<TagEntity | null> {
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

  async findByChannelId(channelId: string): Promise<TagEntity[]> {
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

  async findByChannelIds(channelIds: string[]): Promise<TagEntity[]> {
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

  async findByIds(ids: string[]): Promise<TagEntity[]> {
    if (ids.length === 0) {
      return [];
    }

    return this.repository.find({
      where: { id: In(ids) },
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

  async bulkCreate(tags: Array<Partial<TagEntity>>): Promise<TagEntity[]> {
    if (tags.length === 0) {
      return [];
    }

    // TypeORM insert sẽ tự động batch insert
    const result = await this.repository.insert(tags);

    // Lấy lại các tags vừa tạo với relations
    const insertedIds = result.identifiers.map((item) => item.id as string);
    return this.findByIds(insertedIds);
  }

  async bulkUpdate(
    updates: Array<{ id: string; data: Partial<TagEntity> }>,
  ): Promise<void> {
    if (updates.length === 0) {
      return;
    }

    // Sử dụng transaction để đảm bảo tính nhất quán
    await this.repository.manager.transaction(
      async (transactionalEntityManager) => {
        // TypeORM không có bulk update trực tiếp, nhưng có thể dùng Promise.all
        // hoặc raw query. Ở đây dùng Promise.all vẫn nhanh hơn nhiều so với await từng cái
        const updatePromises = updates.map(({ id, data }) =>
          transactionalEntityManager.update(TagEntity, id, data),
        );

        await Promise.all(updatePromises);
      },
    );
  }

  async bulkDelete(ids: string[]): Promise<void> {
    if (ids.length === 0) {
      return;
    }

    // Sử dụng IN operator để xóa nhiều records cùng lúc
    await this.repository.delete(ids);
  }
}
