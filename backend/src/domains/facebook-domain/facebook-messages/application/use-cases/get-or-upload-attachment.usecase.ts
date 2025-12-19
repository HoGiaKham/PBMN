import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ResourceNotFoundException } from "src/common/exceptions";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { UploadFile } from "src/domains/upload/domain/entities/upload-file.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { AttachmentType } from "src/shared/enums/attachment.enums";
import { FACEBOOK_ATTACHMENTS_QUERY } from "src/shared/value-objects/cache.constants";
import { Repository } from "typeorm";
import { GetFileBufferFromMinIOUseCase } from "./get-file-buffer-from-minio.usecase";
import { UploadAttachmentToFacebookUseCase } from "./upload-attachment-to-facebook.usecase";

/**
 * Use case: Lấy attachmentId từ cache hoặc upload lên Facebook nếu chưa có
 * Cache key được tạo bằng buildCacheKey với pageId và relativePath
 * TTL: 1 giờ (3600 giây)
 */
@Injectable()
export class GetOrUploadAttachmentUseCase {
  private readonly logger = new Logger(GetOrUploadAttachmentUseCase.name);

  constructor(
    @InjectRepository(UploadFile)
    private readonly uploadFileRepo: Repository<UploadFile>,
    private readonly cacheService: CacheService,
    private readonly getFileBufferFromMinIOUseCase: GetFileBufferFromMinIOUseCase,
    private readonly uploadAttachmentToFacebookUseCase: UploadAttachmentToFacebookUseCase,
  ) {}

  async execute(
    pageId: string,
    uploadFileId: string,
    attachmentType: AttachmentType,
    accessToken: string,
    url?: string, // URL từ DTO = relativePath
    name?: string, // Tên file từ DTO
    mimeType?: string, // MIME type từ DTO
  ): Promise<string> {
    let relativePath: string;
    let bucket: string;
    let originalName: string;
    let fileMimeType: string;

    if (url) {
      // Dùng url từ DTO (url đã bao gồm bucket/relativePath)
      // Parse bucket từ đầu url (format: "bucket/relativePath")
      const firstSlashIndex = url.indexOf("/");

      if (firstSlashIndex > 0) {
        // URL có format "bucket/relativePath"
        bucket = url.substring(0, firstSlashIndex);
        relativePath = url.substring(firstSlashIndex + 1);
      } else {
        // URL không có bucket prefix, dùng mặc định
        bucket = "facebook-attachments";
        relativePath = url;
      }

      // Dùng metadata từ DTO nếu có, nếu không thì query DB
      originalName = name || `file_${uploadFileId}`;
      fileMimeType = mimeType || "application/octet-stream";

      // Nếu thiếu metadata, vẫn cần query DB để lấy
      if (!name || !mimeType) {
        const uploadFile = await this.uploadFileRepo.findOne({
          where: { id: uploadFileId },
          select: ["originalName", "mimeType", "bucket"],
        });

        if (uploadFile) {
          originalName = name || uploadFile.originalName;
          fileMimeType = mimeType || uploadFile.mimeType;
        }
      }
    } else {
      // Fallback: query DB nếu không có url
      const uploadFile = await this.uploadFileRepo.findOne({
        where: { id: uploadFileId },
      });

      if (!uploadFile) {
        throw new ResourceNotFoundException("UploadFile", uploadFileId);
      }

      relativePath = uploadFile.relativePath;
      bucket = uploadFile.bucket;
      originalName = uploadFile.originalName;
      fileMimeType = uploadFile.mimeType;
    }

    // 2. Tạo cache key dựa trên pageId và relativePath (buildCacheKey sẽ tự động hash)
    const cacheKey = buildCacheKey(FACEBOOK_ATTACHMENTS_QUERY, {
      pageId,
      relativePath,
    });

    // 3. Check cache trước
    const cachedAttachmentId = await this.cacheService.get<string>(cacheKey);

    if (cachedAttachmentId) {
      this.logger.log(
        `Using cached attachment_id for page ${pageId}, file ${relativePath}: ${cachedAttachmentId}`,
      );
      return cachedAttachmentId;
    }

    // 4. Lấy file buffer từ MinIO
    const fileBuffer = await this.getFileBufferFromMinIOUseCase.execute(
      bucket,
      relativePath,
    );

    // 5. Upload lên Facebook Message Attachments API
    const attachmentId = await this.uploadAttachmentToFacebookUseCase.execute(
      pageId,
      fileBuffer,
      originalName,
      fileMimeType,
      attachmentType,
      accessToken,
    );

    // 6. Cache attachmentId với TTL 1 giờ (3600 giây)
    await this.cacheService.set(cacheKey, attachmentId, {
      ttlSeconds: 3600, // 1 hour
      tags: [`${FACEBOOK_ATTACHMENTS_QUERY}:${pageId}`], // Tag để có thể xóa cache theo page nếu cần
    });

    this.logger.log(
      `Uploaded and cached attachment for page ${pageId}, file ${relativePath} → attachment_id: ${attachmentId}`,
    );

    return attachmentId;
  }
}
