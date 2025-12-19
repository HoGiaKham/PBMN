import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { randomUUID } from "crypto";
import { Client } from "minio";
import { extname } from "path";
import { Repository } from "typeorm";
import { UploadFile } from "../../domain/entities/upload-file.entity";
import { MINIO_CLIENT } from "src/shared/tokens/di.tokens";

/**
 * Use case: Upload file từ Multer (buffer → MinIO)
 */
@Injectable()
export class UploadFileFromMulterUseCase {
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(
    @Inject(MINIO_CLIENT) private readonly minio: Client,
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
    private readonly config: ConfigService,
  ) {
    this.bucket = this.config.getOrThrow<string>("MINIO_BUCKET");
    this.publicUrl = this.config.getOrThrow<string>("MINIO_PUBLIC_URL");
  }

  private generateKey(userId: string | null, originalName: string): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const ext = extname(originalName);
    const safeName = `${Date.now()}-${randomUUID()}${ext}`;
    return `${userId || "public"}/${year}/${month}/${day}/${safeName}`;
  }

  async execute(
    file: Express.Multer.File,
    userId?: string,
  ): Promise<UploadFile & { url: string }> {
    if (!file) throw new BadRequestException("Missing file");

    try {
      const exists = await this.minio.bucketExists(this.bucket);
      if (!exists) {
        await this.minio.makeBucket(this.bucket, "us-east-1");
      }
    } catch (err: any) {
      throw new InternalServerErrorException(
        `MinIO bucket check/create failed: ${err.message}`,
      );
    }

    const key = this.generateKey(userId ?? null, file.originalname);

    try {
      await this.minio.putObject(this.bucket, key, file.buffer, file.size, {
        "Content-Type": file.mimetype,
      });
    } catch (err: any) {
      throw new InternalServerErrorException(
        `Failed to upload object to MinIO: ${err.message}`,
      );
    }

    const url = `${this.publicUrl.replace(/\/$/, "")}/${this.bucket}/${key}`;

    const entity = this.repo.create({
      bucket: this.bucket,
      filename: file.originalname,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      relativePath: key,
      userId: userId ?? null,
      extension: extname(file.originalname).replace(".", ""),
    });

    await this.repo.save(entity);

    return { ...entity, url };
  }
}
