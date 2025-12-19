import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UploadFile } from "../../domain/entities/upload-file.entity";

/**
 * Use case: Lấy file theo ID
 */
@Injectable()
export class FindFileByIdUseCase {
  constructor(
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
  ) {}

  async execute(id: string, userId: string): Promise<UploadFile> {
    const file = await this.repo.findOne({ where: { id, userId } });
    if (!file) throw new NotFoundException("File not found");
    return file;
  }
}


