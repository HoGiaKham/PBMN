import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { Client } from "minio";
import { extname } from "path";
import { Repository } from "typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { UploadFile } from "../../domain/entities/upload-file.entity";
import { MINIO_CLIENT } from "src/shared/tokens/di.tokens";
import { FinalizeUploadDto } from "../dto/finalize-upload.dto";

/**
 * Use case: Finalize upload sau khi client PUT thành công
 */
@Injectable()
export class FinalizeUploadUseCase {
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(
    @Inject(MINIO_CLIENT) private readonly minio: Client,
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
    private readonly config: ConfigService,
    private readonly cache: CacheService,
  ) {
    this.bucket = this.config.getOrThrow<string>("MINIO_BUCKET");
    this.publicUrl = this.config.getOrThrow<string>("MINIO_PUBLIC_URL");
  }

  async execute(
    dto: FinalizeUploadDto,
  ): Promise<UploadFile & { url: string }> {
    const session = await this.cache.get<{
      userId: string;
      key: string;
      originalName: string;
      mimeType: string;
    }>(`upload:session:${dto.sessionId}`);

    if (!session) {
      throw new ForbiddenException("Upload session expired or invalid");
    }

    try {
      await this.minio.statObject(this.bucket, session.key);
    } catch {
      throw new BadRequestException("Object not found on MinIO");
    }

    const entity = this.repo.create({
      bucket: this.bucket,
      filename: session.originalName,
      originalName: session.originalName,
      mimeType: session.mimeType,
      size: dto.size,
      relativePath: session.key,
      userId: session.userId ?? null,
      extension: extname(session.originalName).replace(".", ""),
    });

    await this.repo.save(entity);

    await this.cache.deleteByPattern(`upload:session:${dto.sessionId}`);

    const url = `${this.publicUrl.replace(/\/$/, "")}/${this.bucket}/${session.key}`;

    return { ...entity, url };
  }
}


