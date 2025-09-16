import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { randomUUID } from "crypto";
import { Client } from "minio";
import { extname } from "path";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { TTL_UPLOAD_SESSION } from "src/shared/value-objects/cache.constants";
import { FindOptionsWhere, Repository } from "typeorm";
import { UploadFile } from "./entities/upload-file.entity";

@Injectable()
export class UploadService {
  private readonly bucket: string;
  private readonly publicUrl: string;
  constructor(
    @Inject("MINIO_CLIENT") private readonly minio: Client,
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
    private readonly config: ConfigService,
    private readonly cache: CacheService,
  ) {
    this.bucket = this.config.getOrThrow<string>("MINIO_BUCKET");
    this.publicUrl = this.config.getOrThrow<string>("MINIO_PUBLIC_URL");
  }

  async findByUser(
    userId: number,
    destination?: string,
  ): Promise<UploadFile[]> {
    const where: FindOptionsWhere<UploadFile> = { userId };
    if (destination) where.destination = destination;

    return this.repo.find({ where, order: { createdAt: "DESC" } });
  }

  private generateKey(userId: number | null, originalName: string): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const ext = extname(originalName);
    const safeName = `${Date.now()}-${randomUUID()}${ext}`;
    return `${userId || "public"}/${year}/${month}/${day}/${safeName}`;
  }

  /**
   * Upload truyền thống qua Multer (buffer → MinIO)
   */
  async createFromMulter(file: Express.Multer.File, userId?: number) {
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

  /**
   * Presigned upload: tạo URL để client PUT trực tiếp vào MinIO
   */
  async createPresignedUrl(
    userId: number,
    originalName: string,
    mimeType: string,
    destination?: string,
  ) {
    if (!originalName || !mimeType) {
      throw new BadRequestException("Missing originalName or mimeType");
    }

    const key = this.generateKey(userId ?? null, originalName);
    const sessionId = randomUUID();

    const sessionData = { userId, key, originalName, mimeType, destination };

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
      uploadUrl = uploadUrl.replace(
        `http://${process.env.MINIO_ENDPOINT}:${process.env.MINIO_PORT}`,
        this.publicUrl,
      );
    } catch (err: any) {
      console.debug(err);
      console.dir(err, { depth: null });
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

  /**
   * Presigned upload: finalize sau khi client PUT thành công
   */
  async finalizeUpload(sessionId: string, size: number) {
    const session = await this.cache.get<{
      userId: number;
      key: string;
      originalName: string;
      mimeType: string;
    }>(`upload:session:${sessionId}`);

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
      size,
      relativePath: session.key,
      userId: session.userId ?? null,
      extension: extname(session.originalName).replace(".", ""),
    });

    await this.repo.save(entity);

    await this.cache.deleteByPattern(`upload:session:${sessionId}`);

    const url = `${this.publicUrl.replace(/\/$/, "")}/${this.bucket}/${session.key}`;

    return { ...entity, url };
  }
}
