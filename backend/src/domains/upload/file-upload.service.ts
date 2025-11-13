import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UploadFile } from "./entities/upload-file.entity";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class FileUploadService {
  constructor(
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
  ) {}

  async findAllByUser(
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

  async findOne(id: string, userId: string) {
    const file = await this.repo.findOne({ where: { id, userId } });
    if (!file) throw new NotFoundException("File not found");
    return file;
  }

  async remove(id: string, userId: string) {
    const file = await this.findOne(id, userId);
    await this.repo.remove(file);
    return { success: true };
  }
}
