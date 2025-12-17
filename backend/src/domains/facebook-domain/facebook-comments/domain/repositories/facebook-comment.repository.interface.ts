import { FacebookCommentEntity } from "../entities/facebook-comment.entity";

export interface IFacebookCommentRepository {
  findById(id: string): Promise<FacebookCommentEntity | null>;

  findByCommentId(commentId: string): Promise<FacebookCommentEntity | null>;

  findByPostId(
    postId: string,
    channelId?: string,
  ): Promise<FacebookCommentEntity[]>;

  findByChannelId(
    channelId: string,
    limit: number,
    offset: number,
  ): Promise<FacebookCommentEntity[]>;

  create(data: Partial<FacebookCommentEntity>): Promise<FacebookCommentEntity>;

  update(
    id: string,
    data: Partial<FacebookCommentEntity>,
  ): Promise<FacebookCommentEntity>;

  save(entity: FacebookCommentEntity): Promise<FacebookCommentEntity>;
}

