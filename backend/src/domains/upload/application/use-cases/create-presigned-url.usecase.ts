import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { randomUUID } from "crypto";
import { Client } from "minio";
import { extname } from "path";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_UPLOAD_SESSION } from "src/shared/value-objects/cache.constants";
import { MINIO_CLIENT } from "src/shared/tokens/di.tokens";
import { CreatePresignedUrlDto } from "../dto/create-presigned-url.dto";

/**
 * Use case: Tạo presigned URL để client PUT file trực tiếp lên MinIO
 */
@Injectable()
export class CreatePresignedUrlUseCase {
  private readonly bucket: string;
  private readonly publicUrl: string;

  constructor(
    @Inject(MINIO_CLIENT) private readonly minio: Client,
    private readonly config: ConfigService,
    private readonly cache: CacheService,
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
    userId: string,
    dto: CreatePresignedUrlDto,
  ): Promise<{
    sessionId: string;
    key: string;
    expiresIn: number;
    uploadUrl: string;
    url: string;
  }> {
    if (!dto.originalName || !dto.mimeType) {
      throw new BadRequestException("Missing originalName or mimeType");
    }

    const key = this.generateKey(userId ?? null, dto.originalName);
    const sessionId = randomUUID();

    const sessionData = {
      userId,
      key,
      originalName: dto.originalName,
      mimeType: dto.mimeType,
      destination: dto.destination,
    };

    await this.cache.set(`upload:session:${sessionId}`, sessionData, {
      ttlSeconds: TTL_UPLOAD_SESSION,
      tags: ["upload-session"],
    });

    let uploadUrl: string;
    try {
      uploadUrl = await this.minio.presignedPutObject(
        this.bucket,
        key,
        TTL_UPLOAD_SESSION,
      );
    } catch (err: any) {
      throw new InternalServerErrorException(
        `Failed to create presigned URL: ${err.message}`,
      );
    }

    const url = `${this.publicUrl.replace(/\/$/, "")}/${this.bucket}/${key}`;

    return {
      sessionId,
      key,
      expiresIn: TTL_UPLOAD_SESSION,
      uploadUrl,
      url,
    };
  }
}


