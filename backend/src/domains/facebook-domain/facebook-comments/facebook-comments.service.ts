import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { FacebookCommentEntity } from "./entities/facebook-comment.entity";
import { ResourceNotFoundException } from "src/common/exceptions";

@Injectable()
export class FacebookCommentsService {
  private readonly logger = new Logger(FacebookCommentsService.name);

  constructor(
    @InjectRepository(FacebookCommentEntity)
    private readonly commentRepo: Repository<FacebookCommentEntity>,
  ) {}

  /**
   * Tạo hoặc cập nhật comment từ webhook payload
   */
  async createOrUpdateComment(data: {
    commentId: string;
    postId: string;
    parentId?: string;
    channelId: string;
    fromId: string;
    fromName?: string;
    message?: string;
    createdTime: Date;
    postData?: any;
    rawPayload?: any;
  }): Promise<FacebookCommentEntity> {
    // Tìm comment theo commentId
    const existing = await this.commentRepo.findOne({
      where: { commentId: data.commentId },
    });

    if (existing) {
      // Cập nhật nếu đã tồn tại
      Object.assign(existing, {
        ...data,
        updatedAt: new Date(),
      });
      return await this.commentRepo.save(existing);
    }

    // Tạo mới nếu chưa tồn tại
    const comment = this.commentRepo.create(data);
    return await this.commentRepo.save(comment);
  }

  /**
   * Lấy comment theo ID
   */
  async getById(id: string): Promise<FacebookCommentEntity> {
    const comment = await this.commentRepo.findOne({
      where: { id },
      relations: ["channel"],
    });

    if (!comment) {
      throw new ResourceNotFoundException("FacebookComment", id);
    }

    return comment;
  }

  /**
   * Lấy comment theo Facebook commentId
   */
  async getByCommentId(
    commentId: string,
  ): Promise<FacebookCommentEntity | null> {
    return await this.commentRepo.findOne({
      where: { commentId },
      relations: ["channel"],
    });
  }

  /**
   * Lấy danh sách comments theo postId
   */
  async getByPostId(
    postId: string,
    channelId?: string,
  ): Promise<FacebookCommentEntity[]> {
    const query = this.commentRepo
      .createQueryBuilder("comment")
      .leftJoinAndSelect("comment.channel", "channel")
      .where("comment.postId = :postId", { postId })
      .orderBy("comment.createdTime", "ASC");

    if (channelId) {
      query.andWhere("comment.channelId = :channelId", { channelId });
    }

    return await query.getMany();
  }

  /**
   * Lấy danh sách comments theo channelId
   */
  async getByChannelId(
    channelId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<FacebookCommentEntity[]> {
    return await this.commentRepo.find({
      where: { channelId },
      relations: ["channel"],
      order: { createdTime: "DESC" },
      take: limit,
      skip: offset,
    });
  }
}
