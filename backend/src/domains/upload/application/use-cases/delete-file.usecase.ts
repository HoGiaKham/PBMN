import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UploadFile } from "../../domain/entities/upload-file.entity";
import { FindFileByIdUseCase } from "./find-file-by-id.usecase";

/**
 * Use case: Xóa file
 */
@Injectable()
export class DeleteFileUseCase {
  constructor(
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
    private readonly findFileByIdUseCase: FindFileByIdUseCase,
  ) {}

  async execute(id: string, userId: string): Promise<{ success: boolean }> {
    const file = await this.findFileByIdUseCase.execute(id, userId);
    await this.repo.remove(file);
    return { success: true };
  }
}


