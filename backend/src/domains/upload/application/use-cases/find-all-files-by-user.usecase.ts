import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UploadFile } from "../../domain/entities/upload-file.entity";

/**
 * Use case: Lấy danh sách files theo user (có phân trang)
 */
@Injectable()
export class FindAllFilesByUserUseCase {
  constructor(
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
  ) {}

  async execute(
    userId: string,
    query: PaginatedQuery,
    destination?: string,
  ): Promise<PaginatedResult<UploadFile>> {
    const { page, limit } = query;

    const qb = this.repo
      .createQueryBuilder("file")
      .where("file.userId = :userId", { userId })
      .orderBy("file.createdAt", "DESC");

    if (destination) {
      qb.andWhere("file.destination = :destination", { destination });
    }

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return new PaginatedResult(data, total, page, limit);
  }
}
