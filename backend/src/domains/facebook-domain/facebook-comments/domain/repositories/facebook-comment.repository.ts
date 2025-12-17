import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { FacebookCommentEntity } from "../entities/facebook-comment.entity";
import { IFacebookCommentRepository } from "./facebook-comment.repository.interface";

@Injectable()
export class FacebookCommentRepository implements IFacebookCommentRepository {
  constructor(
    @InjectRepository(FacebookCommentEntity)
    private readonly repository: Repository<FacebookCommentEntity>,
  ) {}

  async findById(id: string): Promise<FacebookCommentEntity | null> {
    return await this.repository.findOne({
      where: { id },
      relations: ["channel"],
    });
  }

  async findByCommentId(
    commentId: string,
  ): Promise<FacebookCommentEntity | null> {
    return await this.repository.findOne({
      where: { commentId },
      relations: ["channel"],
    });
  }

  async findByPostId(
    postId: string,
    channelId?: string,
  ): Promise<FacebookCommentEntity[]> {
    const query = this.repository
      .createQueryBuilder("comment")
      .leftJoinAndSelect("comment.channel", "channel")
      .where("comment.postId = :postId", { postId })
      .orderBy("comment.createdTime", "ASC");

    if (channelId) {
      query.andWhere("comment.channelId = :channelId", { channelId });
    }

    return await query.getMany();
  }

  async findByChannelId(
    channelId: string,
    limit: number,
    offset: number,
  ): Promise<FacebookCommentEntity[]> {
    return await this.repository.find({
      where: { channelId },
      relations: ["channel"],
      order: { createdTime: "DESC" },
      take: limit,
      skip: offset,
    });
  }

  async create(
    data: Partial<FacebookCommentEntity>,
  ): Promise<FacebookCommentEntity> {
    const comment = this.repository.create(data);
    return await this.repository.save(comment);
  }

  async update(
    id: string,
    data: Partial<FacebookCommentEntity>,
  ): Promise<FacebookCommentEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Comment with id ${id} not found after update`);
    }
    return updated;
  }

  async save(entity: FacebookCommentEntity): Promise<FacebookCommentEntity> {
    return await this.repository.save(entity);
  }
}

