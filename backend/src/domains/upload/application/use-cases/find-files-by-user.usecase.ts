import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { FindOptionsWhere, Repository } from "typeorm";
import { UploadFile } from "../../domain/entities/upload-file.entity";

/**
 * Use case: Lấy danh sách files theo user
 */
@Injectable()
export class FindFilesByUserUseCase {
  constructor(
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
  ) {}

  async execute(userId: string, destination?: string): Promise<UploadFile[]> {
    const where: FindOptionsWhere<UploadFile> = { userId };
    if (destination) where.destination = destination;

    return this.repo.find({ where, order: { createdAt: "DESC" } });
  }
}
